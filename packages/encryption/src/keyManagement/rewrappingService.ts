import * as sodium from "libsodium-wrappers";
import { Document } from "mongoose";
import { KeyManager } from "./keyManager";
import { WrappedKey, KEK } from "../types/index";
import { logger } from "../utils/logger";

export interface RewrappingJobConfig {
  kekToRotate: "KEK1" | "KEK2";
  fromVersion: string;
  toVersion: string;
  collections: string[];
  batchSize?: number;
  dryRun?: boolean;
}

export interface RewrappingStats {
  totalProcessed: number;
  totalSuccess: number;
  totalFailed: number;
  collectionStats: Record<
    string,
    {
      processed: number;
      success: number;
      failed: number;
    }
  >;
}

/**
 * Service for re-wrapping DEKs with new KEKs without re-encrypting data
 */
export class RewrappingService {
  private keyManager: KeyManager;

  constructor() {
    this.keyManager = KeyManager.getInstance();
  }

  /**
   * Initialize the rewrapping service
   */
  async initialize(): Promise<void> {
    await sodium.ready;
    await this.keyManager.initialize();
    logger.info("RewrappingService initialized");
  }

  /**
   * Re-wrap all encrypted fields in a document with a new KEK version
   */
  async rewrapDocument(
    doc: Document,
    kekToRotate: "KEK1" | "KEK2",
    fromVersion: string,
    toVersion: string,
    dryRun: boolean = false,
  ): Promise<boolean> {
    try {
      // Extract envelope metadata from document. Middleware may have cleared
      // the field, so fall back to the decryption snapshot if available.
      let metadata: any = doc.get("_encryption");
      if (!metadata || typeof metadata !== "object") {
        const snapshot = (doc as any).__encSnapshot;
        const raw = snapshot?.__encryptionRaw || snapshot?._encryptionRaw || snapshot?.encryptionRaw;
        if (raw) {
          try {
            if (Buffer.isBuffer(raw)) {
              metadata = JSON.parse(raw.toString("utf8"));
            } else if (typeof raw === "string") {
              metadata = JSON.parse(raw);
            } else if (typeof raw === "object") {
              metadata = raw;
            }
          } catch {
            // ignore parse errors; treated as no metadata
          }
        }
      }

      if (!metadata || typeof metadata !== "object") {
        logger.debug(`Document ${doc._id} has no encryption metadata, skipping`);
        return true; // Not an error, just no encrypted fields
      }

      let hasChanges = false;
      const updatedMetadata: Record<string, any> = {};

      // Process each encrypted field
      for (const [fieldName, envelopeData] of Object.entries(metadata)) {
        if (!envelopeData || typeof envelopeData !== "object") {
          logger.warn(`Invalid envelope for field ${fieldName} in document ${doc._id}`);
          continue;
        }

        // Type assertion for envelope data
        const envelope = envelopeData as any;

        // Determine which wrapped DEK to rotate
        const wrappedDEKKey = kekToRotate === "KEK1" ? "wrappedDEK1" : "wrappedDEK2";
        const currentWrappedDEK = envelope[wrappedDEKKey];

        if (!currentWrappedDEK) {
          logger.warn(`No ${wrappedDEKKey} found for field ${fieldName} in document ${doc._id}`);
          continue;
        }

        // Check if this DEK was wrapped with the version we're rotating from
        if (currentWrappedDEK.kekVersion !== fromVersion) {
          logger.debug(
            `Field ${fieldName} in document ${doc._id} uses KEK version ${currentWrappedDEK.kekVersion}, not ${fromVersion}. Skipping.`,
          );
          updatedMetadata[fieldName] = envelope; // Keep unchanged
          continue;
        }

        try {
          // Get old and new KEKs
          const kid = currentWrappedDEK.kid;
          if (!kid) {
            throw new Error(`Missing KEK id in ${wrappedDEKKey} for field ${fieldName}`);
          }
          const oldKEK = await this.keyManager.getKEK(kid, fromVersion);
          const newKEK = await this.keyManager.getKEK(kid, toVersion);

          // Unwrap DEK with old KEK
          const dek = await this.unwrapKey(currentWrappedDEK, oldKEK);

          // Re-wrap DEK with new KEK
          const newWrappedDEK = await this.wrapKey(dek, newKEK);

          // Create updated envelope
          const updatedEnvelope = {
            ...envelope,
            [wrappedDEKKey]: newWrappedDEK,
          };

          updatedMetadata[fieldName] = updatedEnvelope;
          hasChanges = true;

          // Clear DEK from memory immediately
          sodium.memzero(dek);

          logger.debug(`Re-wrapped ${fieldName} in document ${doc._id}: ${fromVersion} → ${toVersion}`);
        } catch (error) {
          logger.error(`Failed to re-wrap field ${fieldName} in document ${doc._id}`, error);
          throw error; // Re-throw to mark document as failed
        }
      }

      // Save changes if not dry run and there are changes
      if (hasChanges && !dryRun) {
        doc.set("_encryption", updatedMetadata);
        await doc.save();
        logger.debug(`Updated encryption metadata for document ${doc._id}`);
      } else if (hasChanges && dryRun) {
        logger.info(`[DRY RUN] Would update encryption metadata for document ${doc._id}`);
      }

      return true;
    } catch (error) {
      logger.error(`Failed to rewrap document ${doc._id}`, error);
      return false;
    }
  }

  /**
   * Unwrap a key using a KEK (copied from EnvelopeEncryption for consistency)
   */
  private async unwrapKey(wrappedKey: WrappedKey, kek: KEK): Promise<Uint8Array> {
    const wrapped = sodium.from_base64(wrappedKey.data, sodium.base64_variants.ORIGINAL);
    const nonce = sodium.from_base64(wrappedKey.nonce, sodium.base64_variants.ORIGINAL);
    const expectedKid = wrappedKey.kid;
    const expectedVersion = wrappedKey.kekVersion;

    // Explicit verification
    if (!expectedKid) throw new Error("Missing KEK id in wrapped key");
    if (kek.id !== expectedKid) {
      throw new Error(`KEK id mismatch: expected ${expectedKid}, got ${kek.id}`);
    }
    if (kek.version !== expectedVersion) {
      throw new Error(`KEK version mismatch: expected ${expectedVersion}, got ${kek.version}`);
    }

    // Verify self-describing header fields
    const expectedAlg = "XChaCha20-Poly1305";
    const expectedWrapVersion = "v1";
    const expectedContext = "KWv1AEAD";
    if (wrappedKey.alg !== expectedAlg) throw new Error("Algorithm mismatch in wrapped key");
    if (wrappedKey.wrapVersion !== expectedWrapVersion) throw new Error("Wrap version mismatch in wrapped key");
    if (wrappedKey.context && wrappedKey.context !== expectedContext) throw new Error("Context mismatch in wrapped key");

    // Derive per-purpose subkey and canonical AAD
    const derivedKey = this.deriveAeadKey(kek);
    const aadFromHeader = this.encodeAAD({
      kid: expectedKid,
      kver: expectedVersion,
      alg: expectedAlg,
      wrapVersion: expectedWrapVersion,
      context: expectedContext,
    });

    const plaintext = sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(null, wrapped, aadFromHeader, nonce, derivedKey);

    sodium.memzero(derivedKey);
    sodium.memzero(aadFromHeader);
    return plaintext;
  }

  /**
   * Wrap a key using a KEK (copied from EnvelopeEncryption for consistency)
   */
  private async wrapKey(key: Uint8Array, kek: KEK): Promise<WrappedKey> {
    // Derive per-purpose subkey for AEAD
    const derivedKey = this.deriveAeadKey(kek);

    // Generate random nonce
    const nonce = this.generateUniqueNonce(kek.id, kek.version);

    // Build canonical AAD from header
    const header = this.buildWrapHeader(kek.id, kek.version);
    const aad = this.encodeAAD(header);

    const wrapped = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(key, aad, null, nonce, derivedKey);

    sodium.memzero(derivedKey);
    sodium.memzero(aad);

    return {
      data: sodium.to_base64(wrapped, sodium.base64_variants.ORIGINAL),
      kekVersion: kek.version,
      nonce: sodium.to_base64(nonce, sodium.base64_variants.ORIGINAL),
      kid: header.kid,
      alg: header.alg,
      wrapVersion: header.wrapVersion,
      context: header.context,
    };
  }

  // --- Internal helpers (duplicated for consistency with core) ---
  private buildWrapHeader(kid: string, kver: string) {
    return { kid, kver, alg: "XChaCha20-Poly1305", wrapVersion: "v1", context: "KWv1AEAD" };
  }
  private encodeAAD(header: { kid: string; kver: string; alg: string; wrapVersion: string; context: string }): Uint8Array {
    const fields: Array<[number, Uint8Array]> = [
      [0x01, sodium.from_string(header.kid)],
      [0x02, sodium.from_string(header.kver)],
      [0x03, sodium.from_string(header.alg)],
      [0x04, sodium.from_string(header.wrapVersion)],
      [0x05, sodium.from_string(header.context)],
    ];
    const totalLen = fields.reduce((acc, [, v]) => acc + 1 + 2 + v.length, 0);
    const out = new Uint8Array(totalLen);
    let off = 0;
    for (const [tag, val] of fields) {
      out[off++] = tag & 0xff;
      out[off++] = (val.length >>> 8) & 0xff;
      out[off++] = val.length & 0xff;
      out.set(val, off);
      off += val.length;
    }
    return out;
  }
  private deriveAeadKey(kek: KEK): Uint8Array {
    const subkeyLen = 32;
    const subkeyId = this.parseVersionToId(kek.version);
    return sodium.crypto_kdf_derive_from_key(subkeyLen, subkeyId, "KWv1AEAD", kek.key);
  }
  private parseVersionToId(version: string): number {
    const m = version.match(/\d+/);
    const n = m ? parseInt(m[0], 10) : 0;
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }
  private static usedNonces: Set<string> = new Set();
  private generateUniqueNonce(kid: string, kver: string): Uint8Array {
    for (let i = 0; i < 10; i++) {
      const nonce = sodium.randombytes_buf(sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES);
      const key = `${kid}:${kver}:${sodium.to_base64(nonce, sodium.base64_variants.ORIGINAL)}`;
      if (!RewrappingService.usedNonces.has(key)) {
        RewrappingService.usedNonces.add(key);
        return nonce;
      }
    }
    return sodium.randombytes_buf(sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES);
  }

  /**
   * Validate that the new KEK version exists and is accessible
   */
  async validateKEKVersion(kekId: "KEK1" | "KEK2", version: string): Promise<boolean> {
    try {
      await this.keyManager.getKEK(kekId, version);
      return true;
    } catch (error) {
      logger.error(`Failed to validate KEK ${kekId} version ${version}`, error);
      return false;
    }
  }

  /**
   * Get statistics about documents that would be affected by rewrapping
   */
  async getImpactAnalysis(
    Model: any,
    kekToRotate: "KEK1" | "KEK2",
    fromVersion: string,
  ): Promise<{
    totalDocuments: number;
    documentsWithEncryption: number;
    documentsToRewrap: number;
    fieldsToRewrap: number;
  }> {
    // Use raw collection to avoid middleware that clears _encryption metadata
    const collection = Model.collection;
    const totalDocuments = await collection.countDocuments({});
    const documentsWithEncryption = await collection.countDocuments({
      _encryption: { $exists: true, $ne: null },
    });

    if (documentsWithEncryption === 0) {
      return {
        totalDocuments,
        documentsWithEncryption: 0,
        documentsToRewrap: 0,
        fieldsToRewrap: 0,
      };
    }

    const sampleSize = Math.min(100, documentsWithEncryption);
    const sampleDocs = await collection
      .find({ _encryption: { $exists: true } })
      .limit(sampleSize)
      .toArray();

    let documentsToRewrap = 0;
    let fieldsToRewrap = 0;

    for (const raw of sampleDocs) {
      const rawMeta = (raw as any)._encryption;
      let metadata: any | undefined;
      if (Buffer.isBuffer(rawMeta)) {
        try {
          metadata = JSON.parse(rawMeta.toString("utf8"));
        } catch {
          metadata = undefined;
        }
      } else if (typeof rawMeta === "string") {
        try {
          metadata = JSON.parse(rawMeta);
        } catch {
          metadata = undefined;
        }
      } else if (rawMeta && typeof rawMeta === "object") {
        // Handle BSON Binary object from MongoDB driver
        const possibleBuffer: any = (rawMeta as any).buffer;
        if (possibleBuffer && Buffer.isBuffer(possibleBuffer)) {
          try {
            metadata = JSON.parse(possibleBuffer.toString("utf8"));
          } catch {
            metadata = undefined;
          }
        } else {
          metadata = rawMeta;
        }
      }
      if (!metadata) continue;

      let docNeedsRewrap = false;
      for (const [, envelopeData] of Object.entries(metadata)) {
        const envelope = envelopeData as any;
        const wrappedDEKKey = kekToRotate === "KEK1" ? "wrappedDEK1" : "wrappedDEK2";
        const wrappedDEK = envelope?.[wrappedDEKKey];
        if (wrappedDEK && wrappedDEK.kekVersion === fromVersion) {
          fieldsToRewrap++;
          docNeedsRewrap = true;
        }
      }
      if (docNeedsRewrap) documentsToRewrap++;
    }

    const ratio = documentsWithEncryption / sampleSize;
    return {
      totalDocuments,
      documentsWithEncryption,
      documentsToRewrap: Math.round(documentsToRewrap * ratio),
      fieldsToRewrap: Math.round(fieldsToRewrap * ratio),
    };
  }
}
