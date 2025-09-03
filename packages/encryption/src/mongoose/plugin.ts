import { Schema, Document } from "mongoose";
import sodium from "libsodium-wrappers";
import { EnvelopeEncryption } from "../core/envelope";
import {
  FieldEncryptionOptions,
  SchemaEncryptionOptions,
  Envelope,
} from "../types/index";
import { logger } from "../utils/logger";
import { KeyManager } from "../keyManagement/keyManager";
import { hashWithPepper } from "../utils/argon2";

/**
 * Mongoose plugin for automatic field encryption
 */
export function applyEncryption(
  schema: Schema,
  options?: SchemaEncryptionOptions,
) {
  const encryptionField = options?.encryptionField || "_encryption";
  const excludeFields = new Set(options?.excludeFields || []);

  // Create envelope encryption instance
  const envelopeEncryption = new EnvelopeEncryption();

  // Track which fields need encryption and their options
  const encryptedFields = new Map<string, FieldEncryptionOptions>();
  const lookupFields = new Set<string>();

  // Analyze schema to find fields that need encryption
  schema.eachPath((pathname, schemaType) => {
    // Skip internal fields
    if (
      pathname === "_id" ||
      pathname === "__v" ||
      pathname === "createdAt" ||
      pathname === "updatedAt" ||
      pathname === encryptionField
    )
      return;

    // Skip excluded fields
    if (excludeFields.has(pathname)) return;

    const fieldOptions = schemaType.options as FieldEncryptionOptions;

    // Check if field should be processed (encrypted or hashed)
    let shouldProcess = true; // Default to processing all fields

    // Skip encryption only if explicitly marked with secret: false
    if (fieldOptions.secret === false) {
      shouldProcess = false;
    }

    // Skip encryption for ObjectId fields - NEVER encrypt ObjectIds as it breaks indexing and references
    if (schemaType.instance === "ObjectId") {
      if (fieldOptions.secret === true) {
        logger.warn(
          `Field ${pathname}: ObjectId fields should not be encrypted. Ignoring 'secret: true' flag.`,
        );
      }
      shouldProcess = false;
    }

    // Skip encryption for certain field types that typically shouldn't be encrypted
    const nonEncryptableTypes = ["Boolean", "Date"];
    if (
      nonEncryptableTypes.includes(schemaType.instance) &&
      fieldOptions.secret !== true
    ) {
      shouldProcess = false;
    }

    if (shouldProcess) {
      const schemaType = schema.path(pathname) as any;

      /* -------------------------- BUILT-IN TRANSFORMATIONS WORKAROUND -------------------------- */
      /* STEP 1~5 is for handling the case where the field is a string and has transformations applied to it.
 This is to ensure that the transformations are applied correctly to the encrypted value.
 If not, it will cause the encrypted value to be transformed incorrectly.
 Resulting error when trying to decrypt the value.
 */
      // Step 1: Capture original transformation intentions
      const originalOptions = { ...schemaType.options };
      const needsTransforms =
        originalOptions.lowercase || originalOptions.uppercase;

      // Step 2: Apply transformations in an EARLY pre-save hook (before encryption)
      if (needsTransforms) {
        schema.pre("save", function (this: any) {
          const value = this.get(pathname);

          if (
            value !== undefined &&
            value !== null &&
            typeof value === "string"
          ) {
            let transformedValue = value;

            // Apply transformations in correct order
            if (originalOptions.lowercase === true) {
              transformedValue = transformedValue.toLowerCase();
            }

            if (originalOptions.uppercase === true) {
              transformedValue = transformedValue.toUpperCase();
            }

            // Set the transformed value back
            if (transformedValue !== value) {
              this.set(pathname, transformedValue);
            }
          }
        });
      }

      // Step 3: Remove problematic built-in setters that were already added
      if (schemaType.setters && schemaType.setters.length > 0) {
        // Filter out only the data-transforming setters
        schemaType.setters = schemaType.setters.filter((setter: any) => {
          // Remove setters that transform string data
          if (setter.toString().includes("toLowerCase")) {
            return false; // Remove this setter
          }
          if (setter.toString().includes("toUpperCase")) {
            return false; // Remove this setter
          }
          return true; // Keep other setters
        });
      }

      // Step 4: Remove the options that would create these setters
      delete schemaType.options.lowercase;
      delete schemaType.options.uppercase;

      // Step 5: Override the set() method to selectively block problematic setters
      const originalSet = schemaType.set.bind(schemaType);

      schemaType.set = function (fn: any) {
        if (typeof fn === "function") {
          const fnString = fn.toString();

          // Block setters that would transform the data
          if (
            fnString.includes("toLowerCase") ||
            fnString.includes("toUpperCase")
          ) {
            return this; // Don't add the setter
          }
        }

        return originalSet(fn); // Add non-problematic setters
      };
      /* -------------------------- END OF BUILT-IN TRANSFORMATIONS WORKAROUND -------------------------- */

      // If both hash and lookup are set, disable lookup (cannot search hashed fields)
      if ((fieldOptions as any).hash === true && fieldOptions.lookup) {
        logger.warn(
          `Field ${pathname}: 'hash: true' is incompatible with 'lookup: true'. Disabling lookup.`,
        );
        (fieldOptions as any).lookup = false;
      }

      encryptedFields.set(pathname, fieldOptions);

      // Track lookup fields
      if (fieldOptions.lookup && !(fieldOptions as any).hash) {
        lookupFields.add(pathname);

        // Add index field to schema
        const indexFieldName = `${pathname}_idx`;
        schema.add({
          [indexFieldName]: {
            type: String,
            index: true,
          },
        });
      }
    }
  });

  // Add encryption metadata field
  schema.add({
    [encryptionField]: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
  });

  // Pre-save hook to encrypt/hash fields
  schema.pre("save", async function (this: Document) {
    if (encryptedFields.size === 0) return;
    logger.info("save", { encryptedFields });
    const encryptionMetadata: Record<string, any> = {};
    const snapshot = (this as any).__encSnapshot as
      | undefined
      | {
          _encryptionRaw?: Buffer | any;
          [fieldPath: string]: any;
        };

    for (const [fieldPath, fieldOptions] of encryptedFields) {
      const value = this.get(fieldPath);

      // Skip null/undefined values
      if (value == null) continue;

      // Check if modified
      if (this.isModified(fieldPath)) {
        // If we have a snapshot and the plaintext wasn't actually changed by the user,
        // restore original ciphertext and skip re-encryption
        if (
          snapshot &&
          snapshot[fieldPath] &&
          value === snapshot[fieldPath].plaintext
        ) {
          this.set(fieldPath, snapshot[fieldPath].ciphertext);
          continue;
        }
        try {
          // If hash is requested, hash instead of encrypt
          if ((fieldOptions as any).hash === true) {
            if (typeof value !== "string") {
              throw new Error(`Hash field ${fieldPath} must be a string`);
            }
            // Avoid double-hashing if value already looks like an argon2id hash with pepper version suffix
            const looksHashed = /^\$argon2id\$.+::pepver:.+$/i.test(value);
            if (!looksHashed) {
              const { hash } = await hashWithPepper(value);
              this.set(fieldPath, hash);
            }
            // For hashed fields, do not store envelope metadata and do not create blind index
            continue;
          }

          // Get the original field type for proper conversion later
          const fieldType = this.schema.path(fieldPath).instance;
          const originalType = typeof value;

          // Convert value to string for encryption if it's not already
          let valueToEncrypt = value;
          if (typeof value !== "string") {
            if (Buffer.isBuffer(value)) {
              valueToEncrypt = value.toString("base64");
            } else if (value instanceof Date) {
              valueToEncrypt = value.toISOString();
            } else if (typeof value === "object") {
              valueToEncrypt = JSON.stringify(value);
            } else {
              valueToEncrypt = String(value);
            }
          }

          // Encrypt the value
          const envelope = await envelopeEncryption.seal(valueToEncrypt);

          // Store encrypted value
          this.set(fieldPath, envelope.ciphertext);

          // Store metadata with type information for proper decryption
          encryptionMetadata[fieldPath] = {
            algorithm: envelope.algorithm,
            wrappedDEK1: envelope.wrappedDEK1,
            wrappedDEK2: envelope.wrappedDEK2,
            timestamp: envelope.timestamp,
            fieldType: fieldType, // Mongoose schema type (String, Number, Date, etc.)
            originalType: originalType, // JavaScript type at encryption time
          };

          // Create lookup index if needed
          if (lookupFields.has(fieldPath)) {
            const indexValue = await createBlindIndex(value.toString());
            this.set(`${fieldPath}_idx`, indexValue);
          }

          // Log PII fields if marked
          if (fieldOptions.personal) {
            logger.debug("Encrypting PII field", { field: fieldPath });
          }
        } catch (error) {
          logger.error(`Failed to encrypt field: ${fieldPath}`, error);
          throw error;
        }
      }
    }

    // Update encryption metadata if any fields were encrypted
    if (Object.keys(encryptionMetadata).length > 0) {
      const existingMetadata = this.get(encryptionField) || {};
      this.set(
        encryptionField,
        Buffer.from(
          JSON.stringify({ ...existingMetadata, ...encryptionMetadata }),
        ),
      );
    } else {
      // No fields were re-encrypted in this save operation.
      // If the document already has _encryption set (possibly by an external
      // process like a rewrapping operation), preserve it as-is.
      const currentMeta: any = this.get(encryptionField);
      if (currentMeta !== undefined && currentMeta !== null) {
        // Normalize to Buffer JSON if needed
        if (Buffer.isBuffer(currentMeta)) {
          // Already correct form - keep as is
          this.set(encryptionField, currentMeta);
        } else if (typeof currentMeta === "string") {
          this.set(encryptionField, Buffer.from(currentMeta));
        } else if (typeof currentMeta === "object") {
          // Could be a plain object from rewrapping; stringify to Buffer
          try {
            this.set(encryptionField, Buffer.from(JSON.stringify(currentMeta)));
          } catch {
            // Fallback to snapshot if stringify fails
            if ((snapshot as any)?._encryptionRaw) {
              this.set(encryptionField, (snapshot as any)._encryptionRaw);
            }
          }
        }
      } else if ((snapshot as any)?._encryptionRaw) {
        // No current metadata; restore original encryption metadata snapshot
        this.set(encryptionField, (snapshot as any)._encryptionRaw);
      }
    }
  });

  schema.post("save", async function (doc: Document) {
    // Only decrypt if this was a create operation (new document)
    if (doc.isNew === false) {
      await decryptDocument(doc, encryptedFields, encryptionField);
    }
  });

  // Post-init hook to decrypt fields after loading from database
  schema.post("init", async function (this: Document) {
    await decryptDocument(this, encryptedFields, encryptionField);
  });

  // Post-find hooks to decrypt fields
  schema.post("find", async function (docs: Document[]) {
    await Promise.all(
      docs.map((doc) => decryptDocument(doc, encryptedFields, encryptionField)),
    );
  });

  schema.post("findOne", async function (doc: Document | null) {
    if (doc) {
      await decryptDocument(doc, encryptedFields, encryptionField);
    }
  });

  schema.post("findOneAndUpdate", async function (doc: Document | null) {
    if (doc) {
      await decryptDocument(doc, encryptedFields, encryptionField);
    }
  });

  // Hook into query middleware to automatically handle encrypted field searches
  const queryMiddleware = [
    "find",
    "findOne",
    "findOneAndUpdate",
    "findOneAndDelete",
    "findOneAndReplace",
    "updateOne",
    "updateMany",
    "deleteOne",
    "deleteMany",
    "countDocuments",
    "distinct",
  ];

  // Add pre hooks for all query middleware
  queryMiddleware.forEach((method) => {
    schema.pre(method as any, async function (this: any) {
      const query = this.getQuery();
      const update = this.getUpdate ? this.getUpdate() : null;

      // Transform query conditions for lookup fields
      if (query) {
        const transformedQuery = await transformQueryForEncryptedFields(
          query,
          lookupFields,
        );
        this.setQuery(transformedQuery);
      }

      // Transform update operations for encrypted fields
      if (update && (method.includes("update") || method.includes("replace"))) {
        const transformedUpdate = await transformUpdateForEncryptedFields(
          update,
          encryptedFields,
          lookupFields,
          schema,
        );
        this.setUpdate(transformedUpdate);
      }
    });
  });

  // Add method to re-encrypt document with new KEKs
  schema.methods.reencrypt = async function (this: Document) {
    const encryptionMetadata = this.get(encryptionField);
    if (!encryptionMetadata) return;

    for (const [fieldPath, metadata] of Object.entries(encryptionMetadata)) {
      if (encryptedFields.has(fieldPath)) {
        // Create envelope from stored data
        const metadataTyped = metadata as any;
        const envelope: Envelope = {
          ciphertext: this.get(fieldPath),
          algorithm: metadataTyped.algorithm,
          wrappedDEK1: metadataTyped.wrappedDEK1,
          wrappedDEK2: metadataTyped.wrappedDEK2,
          timestamp: metadataTyped.timestamp,
        };

        // Decrypt with old KEKs
        const plaintext = await envelopeEncryption.unseal(envelope);

        // Re-encrypt with current KEKs
        const newEnvelope = await envelopeEncryption.seal(plaintext);

        // Update document
        this.set(fieldPath, newEnvelope.ciphertext);
        encryptionMetadata[fieldPath] = {
          algorithm: newEnvelope.algorithm,
          wrappedDEK1: newEnvelope.wrappedDEK1,
          wrappedDEK2: newEnvelope.wrappedDEK2,
          timestamp: newEnvelope.timestamp,
          fieldType: metadataTyped.fieldType, // Preserve field type
          originalType: metadataTyped.originalType, // Preserve original type
        };
      }
    }

    this.set(encryptionField, encryptionMetadata);
    await this.save();
  };
}

/**
 * Decrypt fields in a document
 */
async function decryptDocument(
  doc: Document,
  encryptedFields: Map<string, FieldEncryptionOptions>,
  encryptionField: string,
): Promise<void> {
  const envelopeEncryption = new EnvelopeEncryption();
  const encFieldVal: any = doc.get(encryptionField);
  const rawMetaBuffer: Buffer | undefined = Buffer.isBuffer(encFieldVal)
    ? encFieldVal
    : encFieldVal?.buffer
      ? encFieldVal.buffer
      : undefined;
  const encryptionMetadata = rawMetaBuffer
    ? JSON.parse(rawMetaBuffer.toString("utf8"))
    : undefined;

  if (!encryptionMetadata) return;

  const snapshot = ((doc as any).__encSnapshot =
    (doc as any).__encSnapshot || {}) as any;
  snapshot._encryptionRaw = rawMetaBuffer ?? encFieldVal;

  for (const [fieldPath, metadata] of Object.entries(
    encryptionMetadata as any,
  )) {
    if (
      fieldPath === "_id" ||
      fieldPath === "__v" ||
      fieldPath === "createdAt" ||
      fieldPath === "updatedAt"
    )
      continue;

    if (encryptedFields.has(fieldPath)) {
      try {
        // Create envelope from stored data
        const metadataTyped = metadata as any;
        const rawCiphertext = doc.get(fieldPath);

        // Validate that we have all required components
        if (!rawCiphertext) {
          throw new Error(`Missing ciphertext for field ${fieldPath}`);
        }
        if (!metadataTyped.wrappedDEK1 || !metadataTyped.wrappedDEK2) {
          throw new Error(`Missing wrapped DEKs for field ${fieldPath}`);
        }
        if (!metadataTyped.algorithm) {
          throw new Error(`Missing algorithm for field ${fieldPath}`);
        }

        // Clean and validate ciphertext - handle common MongoDB/Mongoose issues
        let cleanCiphertext: string;
        if (typeof rawCiphertext === "string") {
          // Trim whitespace that might be added by MongoDB/Mongoose
          cleanCiphertext = rawCiphertext.trim();
        } else if (Buffer.isBuffer(rawCiphertext)) {
          // Handle case where MongoDB stores as Buffer
          cleanCiphertext = rawCiphertext.toString("utf8").trim();
        } else {
          throw new Error(
            `Invalid ciphertext type for field ${fieldPath}: ${typeof rawCiphertext}`,
          );
        }

        // Validate base64 format
        if (!cleanCiphertext || !/^[A-Za-z0-9+/]+=*$/.test(cleanCiphertext)) {
          throw new Error(
            `Invalid base64 ciphertext format for field ${fieldPath}`,
          );
        }

        // Clean wrapped key data - handle the same issues
        const cleanWrappedDEK1 = {
          data:
            typeof metadataTyped.wrappedDEK1.data === "string"
              ? metadataTyped.wrappedDEK1.data.trim()
              : metadataTyped.wrappedDEK1.data,
          kekVersion: metadataTyped.wrappedDEK1.kekVersion,
          nonce:
            typeof metadataTyped.wrappedDEK1.nonce === "string"
              ? metadataTyped.wrappedDEK1.nonce.trim()
              : metadataTyped.wrappedDEK1.nonce,
        };

        const cleanWrappedDEK2 = {
          data:
            typeof metadataTyped.wrappedDEK2.data === "string"
              ? metadataTyped.wrappedDEK2.data.trim()
              : metadataTyped.wrappedDEK2.data,
          kekVersion: metadataTyped.wrappedDEK2.kekVersion,
          nonce:
            typeof metadataTyped.wrappedDEK2.nonce === "string"
              ? metadataTyped.wrappedDEK2.nonce.trim()
              : metadataTyped.wrappedDEK2.nonce,
        };

        const envelope: Envelope = {
          ciphertext: cleanCiphertext,
          algorithm: metadataTyped.algorithm,
          wrappedDEK1: cleanWrappedDEK1,
          wrappedDEK2: cleanWrappedDEK2,
          timestamp: metadataTyped.timestamp,
        };

        // Decrypt the value
        const plaintext = await envelopeEncryption.unseal(envelope);

        // Convert plaintext to string for processing (unseal returns string or Buffer)
        const plaintextStr = Buffer.isBuffer(plaintext)
          ? plaintext.toString("utf8")
          : plaintext;

        // Convert back to original type using stored metadata
        let restoredValue: any = plaintextStr;

        try {
          // Convert based on the original field type
          switch (metadataTyped.fieldType) {
            case "Number":
              restoredValue = Number(plaintextStr);
              if (isNaN(restoredValue)) {
                throw new Error(`Cannot convert "${plaintextStr}" to Number`);
              }
              break;

            case "Date":
              restoredValue = new Date(plaintextStr);
              if (isNaN(restoredValue.getTime())) {
                throw new Error(`Cannot convert "${plaintextStr}" to Date`);
              }
              break;

            case "Boolean":
              if (plaintextStr === "true") restoredValue = true;
              else if (plaintextStr === "false") restoredValue = false;
              else restoredValue = Boolean(plaintextStr);
              break;

            case "Buffer":
              restoredValue = Buffer.from(plaintextStr, "base64");
              break;

            case "ObjectID":
            case "ObjectId":
              // Keep as string for ObjectId - Mongoose will handle conversion
              restoredValue = plaintextStr;
              break;

            case "Mixed":
            case "Object":
              try {
                restoredValue = JSON.parse(plaintextStr);
              } catch (e) {
                // If JSON parsing fails, keep as string
                restoredValue = plaintextStr;
              }
              break;

            case "Array":
              try {
                restoredValue = JSON.parse(plaintextStr);
                if (!Array.isArray(restoredValue)) {
                  restoredValue = [plaintextStr]; // Fallback to array with string
                }
              } catch (e) {
                restoredValue = [plaintextStr]; // Fallback to array with string
              }
              break;

            case "String":
            default:
              restoredValue = plaintextStr;
              break;
          }
        } catch (typeError) {
          logger.warn(
            `Type conversion failed for field ${fieldPath}, using string value:`,
            typeError,
          );
          restoredValue = plaintextStr; // Fallback to string
        }
        // Set the restored value
        doc.set(fieldPath, restoredValue);
        // Save snapshot for later save comparison
        snapshot[fieldPath] = {
          plaintext: restoredValue,
          ciphertext: cleanCiphertext,
          metadata: metadataTyped,
        };
      } catch (error) {
        logger.error(`Failed to decrypt field: ${fieldPath}`, error);
        // Leave encrypted value in place
      }
    }
  }
  // Clear the encryption field more safely to avoid document corruption
  doc.set(encryptionField, undefined);
  doc.markModified(encryptionField);
}

// Cache for the derived blind index key
let blindIndexKey: Uint8Array | null = null;

/**
 * Get or derive the blind index key from KEK
 */
async function getBlindIndexKey(): Promise<Uint8Array> {
  if (blindIndexKey) {
    return blindIndexKey;
  }

  try {
    await sodium.ready;

    // Get KEK1 from the key manager singleton
    const keyManager = KeyManager.getInstance();
    await keyManager.initialize();
    const kek1 = await keyManager.getKEK("KEK1");

    // Use crypto_kdf_derive_from_key to derive a 32-byte key for blind indexing
    // This ensures the blind index key is different from the KEK but consistently derived
    blindIndexKey = sodium.crypto_kdf_derive_from_key(
      32, // key length
      1, // subkey id (fixed for blind index)
      "BlindIdx", // 8-byte context (padded)
      kek1.key,
    );

    logger.debug("Derived blind index key from KEK1");
    return blindIndexKey;
  } catch (error) {
    logger.error("Failed to derive blind index key, using fallback", error);

    // Fallback to a deterministic key if KEK is not available
    // This ensures the plugin works in test environments
    blindIndexKey = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      blindIndexKey[i] = (i * 7 + 13) % 256; // Deterministic but not all zeros
    }

    return blindIndexKey;
  }
}

/**
 * Transform query conditions to use blind indexes for lookup fields
 */
async function transformQueryForEncryptedFields(
  query: any,
  lookupFields: Set<string>,
): Promise<any> {
  const transformed = { ...query };

  for (const [key, value] of Object.entries(query)) {
    // Handle simple field queries
    if (lookupFields.has(key) && typeof value === "string") {
      // Transform to use blind index
      const indexValue = await createBlindIndex(value);
      delete transformed[key];
      transformed[`${key}_idx`] = indexValue;
    }

    // Handle $in queries
    else if (lookupFields.has(key) && value && typeof value === "object") {
      const queryValue = value as any;
      if (queryValue.$in && Array.isArray(queryValue.$in)) {
        const indexValues = await Promise.all(
          queryValue.$in.map((v: any) =>
            typeof v === "string" ? createBlindIndex(v) : v,
          ),
        );
        delete transformed[key];
        transformed[`${key}_idx`] = { $in: indexValues };
      }
      // Handle $eq queries
      else if (queryValue.$eq && typeof queryValue.$eq === "string") {
        const indexValue = await createBlindIndex(queryValue.$eq);
        delete transformed[key];
        transformed[`${key}_idx`] = indexValue;
      }
      // Handle regex queries by converting to index lookups if possible
      else if (queryValue.$regex && queryValue.$options === "i") {
        // Case-insensitive regex not supported for encrypted fields
        logger.warn(
          `Case-insensitive regex search not supported for encrypted field: ${key}`,
        );
        delete transformed[key];
        transformed[`${key}_idx`] = { $exists: false }; // Will return no results
      }
    }

    // Handle nested objects recursively (only for plain objects)
    // Avoid recursing into special BSON/Mongoose types (e.g., ObjectId, Date, Buffer)
    else if (
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      !(value as any).$regex
    ) {
      const ctorName = (value as any)?.constructor?.name;
      const isBsonObjectId = (value as any)?._bsontype === "ObjectID";
      const isPlainObject =
        Object.prototype.toString.call(value) === "[object Object]";

      if (
        isBsonObjectId ||
        ctorName === "ObjectId" ||
        ctorName === "Date" ||
        Buffer.isBuffer(value)
      ) {
        transformed[key] = value; // keep as-is
      } else if (isPlainObject) {
        transformed[key] = await transformQueryForEncryptedFields(
          value,
          lookupFields,
        );
      } else {
        transformed[key] = value; // keep unknown object types as-is
      }
    }
  }

  return transformed;
}

/**
 * Transform update operations to handle encrypted fields
 */
async function transformUpdateForEncryptedFields(
  update: any,
  encryptedFields: Map<string, FieldEncryptionOptions>,
  lookupFields: Set<string>,
  schema: Schema,
): Promise<any> {
  const envelopeEncryption = new EnvelopeEncryption();
  if (!update || typeof update !== "object") {
    return update;
  }

  const transformed = { ...update };

  // Handle $set operations
  if (transformed.$set) {
    const newSet: any = {};
    const meta: Record<string, any> = {};

    for (const [key, value] of Object.entries(transformed.$set)) {
      // Additional safety check: never encrypt ObjectId fields even if somehow marked for encryption
      const fieldPath = schema.path(key);
      if (fieldPath && fieldPath.instance === "ObjectId") {
        newSet[key] = value; // Keep ObjectId as-is
        continue;
      }

      if (encryptedFields.has(key)) {
        const options = encryptedFields.get(key) as any;
        if (options?.hash === true) {
          if (typeof value !== "string") {
            throw new Error(`Hash field ${key} must be a string`);
          }
          const looksHashed = /^\$argon2id\$.+::pepver:.+$/i.test(value);
          if (looksHashed) {
            newSet[key] = value;
          } else {
            const { hash } = await hashWithPepper(value);
            newSet[key] = hash;
          }
          // No blind index for hashed fields
        } else {
          // Encrypt the value
          const envelope = await envelopeEncryption.seal(value as any);
          newSet[key] = envelope.ciphertext;
          meta[key] = {
            algorithm: envelope.algorithm,
            wrappedDEK1: envelope.wrappedDEK1,
            wrappedDEK2: envelope.wrappedDEK2,
            timestamp: envelope.timestamp,
            fieldType: "String",
            originalType: typeof value,
          };

          // Create blind index if needed
          if (lookupFields.has(key) && value !== null && value !== undefined) {
            const indexValue = await createBlindIndex(String(value));
            newSet[`${key}_idx`] = indexValue;
          }
        }
        // Note: Encryption metadata for encrypt path is handled by pre-save
      } else {
        newSet[key] = value;
      }
    }

    transformed.$set = newSet;
    if (Object.keys(meta).length > 0) {
      transformed.$set._encryption = Buffer.from(JSON.stringify(meta));
    }
  }

  // Handle direct assignment updates (no $set provided)
  if (!transformed.$set) {
    const directKeys = Object.keys(transformed).filter(
      (k) => !k.startsWith("$"),
    );
    if (directKeys.length > 0) {
      const newSet: any = {};
      const meta: Record<string, any> = {};
      for (const key of directKeys) {
        const value = (transformed as any)[key];

        // Additional safety check: never encrypt ObjectId fields even if somehow marked for encryption
        const fieldPath = schema.path(key);
        if (fieldPath && fieldPath.instance === "ObjectId") {
          newSet[key] = value; // Keep ObjectId as-is
          delete (transformed as any)[key];
          continue;
        }

        if (encryptedFields.has(key)) {
          const options = encryptedFields.get(key) as any;
          if (options?.hash === true) {
            if (typeof value !== "string") {
              throw new Error(`Hash field ${key} must be a string`);
            }
            const looksHashed = /^\$argon2id\$.+::pepver:.+$/i.test(value);
            if (looksHashed) {
              newSet[key] = value;
            } else {
              const { hash } = await hashWithPepper(value);
              newSet[key] = hash;
            }
          } else {
            const envelope = await envelopeEncryption.seal(value as any);
            newSet[key] = envelope.ciphertext;
            meta[key] = {
              algorithm: envelope.algorithm,
              wrappedDEK1: envelope.wrappedDEK1,
              wrappedDEK2: envelope.wrappedDEK2,
              timestamp: envelope.timestamp,
              fieldType: "String",
              originalType: typeof value,
            };
            if (
              lookupFields.has(key) &&
              value !== null &&
              value !== undefined
            ) {
              const indexValue = await createBlindIndex(String(value));
              newSet[`${key}_idx`] = indexValue;
            }
          }
        } else {
          newSet[key] = value;
        }
        delete (transformed as any)[key];
      }
      transformed.$set = newSet;
      if (Object.keys(meta).length > 0) {
        transformed.$set._encryption = Buffer.from(JSON.stringify(meta));
      }
    }
  }

  return transformed;
}

/**
 * Create a blind index for searchable encrypted fields
 */
export async function createBlindIndex(value: string): Promise<string> {
  await sodium.ready;

  // Get the derived blind index key
  const key = await getBlindIndexKey();

  // Create HMAC of the value
  const hmac = sodium.crypto_auth(
    sodium.from_string(value.toLowerCase().trim()),
    key,
  );

  // Return base64 encoded HMAC
  return sodium.to_base64(hmac, sodium.base64_variants.ORIGINAL);
}
