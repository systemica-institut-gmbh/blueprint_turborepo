import * as sodium from "libsodium-wrappers";
import { Document } from "mongoose";

import {
  buildWrapHeader,
  DEFAULT_ALG,
  DEFAULT_CONTEXT,
  DEFAULT_WRAP_VERSION,
  deriveAeadKey,
  encodeAAD,
  generateUniqueNonce,
} from "../core/aad";
import type { WrappedKey } from "../types/envelope";
import type { KEK } from "../types/kek";
import { logger } from "../utils/logger";
import { KeyManager } from "./keyManager";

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
        const raw =
          snapshot?.__encryptionRaw ||
          snapshot?._encryptionRaw ||
          snapshot?.encryptionRaw;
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
        logger.debug(
          `Document ${doc._id} has no encryption metadata, skipping`,
        );
        return true; // Not an error, just no encrypted fields
      }

      let hasChanges = false;
      const updatedMetadata: Record<string, any> = {};

      // Process each encrypted field
      for (const [fieldName, envelopeData] of Object.entries(metadata)) {
        if (!envelopeData || typeof envelopeData !== "object") {
          logger.warn(
            `Invalid envelope for field ${fieldName} in document ${doc._id}`,
          );
          continue;
        }

        // Type assertion for envelope data
        const envelope = envelopeData as any;

        // Determine which wrapped DEK to rotate
        const wrappedDEKKey =
          kekToRotate === "KEK1" ? "wrappedDEK1" : "wrappedDEK2";
        const currentWrappedDEK = envelope[wrappedDEKKey];

        if (!currentWrappedDEK) {
          logger.warn(
            `No ${wrappedDEKKey} found for field ${fieldName} in document ${doc._id}`,
          );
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
            throw new Error(
              `Missing KEK id in ${wrappedDEKKey} for field ${fieldName}`,
            );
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

          logger.debug(
            `Re-wrapped ${fieldName} in document ${doc._id}: ${fromVersion} → ${toVersion}`,
          );
        } catch (error) {
          logger.error(
            `Failed to re-wrap field ${fieldName} in document ${doc._id}`,
            error,
          );
          // Continue with other fields instead of failing whole document
          continue;
        }
      }

      // Save changes if not dry run and there are changes
      if (hasChanges && !dryRun) {
        // Read current raw metadata from DB, merge, and persist
        const coll: any =
          (doc as any).constructor?.collection || (doc as any).collection;
        const current = await coll.findOne({ _id: (doc as any)._id });
        let currentMeta: any = undefined;
        const rawMeta = current?._encryption;
        if (rawMeta) {
          try {
            if (Buffer.isBuffer(rawMeta))
              currentMeta = JSON.parse(rawMeta.toString("utf8"));
            else if (typeof rawMeta === "string")
              currentMeta = JSON.parse(rawMeta);
            else if (rawMeta?.buffer && Buffer.isBuffer(rawMeta.buffer))
              currentMeta = JSON.parse(rawMeta.buffer.toString("utf8"));
            else if (typeof rawMeta === "object") currentMeta = rawMeta;
          } catch {
            currentMeta = undefined;
          }
        }
        const base = currentMeta || metadata || {};
        const merged = { ...base, ...updatedMetadata };
        await coll.updateOne(
          { _id: (doc as any)._id },
          { $set: { _encryption: merged } },
        );
        logger.debug(`Updated encryption metadata for document ${doc._id}`);
      } else if (hasChanges && dryRun) {
        logger.info(
          `[DRY RUN] Would update encryption metadata for document ${doc._id}`,
        );
      }

      return true;
    } catch (error) {
      logger.error(`Failed to rewrap document ${doc._id}`, error);
      // In dry-run mode, don't fail the job due to document-level errors
      return dryRun ? true : false;
    }
  }

  /**
   * Unwrap a key using a KEK (copied from EnvelopeEncryption for consistency)
   */
  private async unwrapKey(
    wrappedKey: WrappedKey,
    kek: KEK,
  ): Promise<Uint8Array> {
    const wrapped = sodium.from_base64(
      wrappedKey.data,
      sodium.base64_variants.ORIGINAL,
    );
    const nonce = sodium.from_base64(
      wrappedKey.nonce,
      sodium.base64_variants.ORIGINAL,
    );
    const expectedKid = wrappedKey.kid;
    const expectedVersion = wrappedKey.kekVersion;

    // Explicit verification
    if (!expectedKid) throw new Error("Missing KEK id in wrapped key");
    if (kek.id !== expectedKid) {
      throw new Error(
        `KEK id mismatch: expected ${expectedKid}, got ${kek.id}`,
      );
    }
    if (kek.version !== expectedVersion) {
      throw new Error(
        `KEK version mismatch: expected ${expectedVersion}, got ${kek.version}`,
      );
    }

    // Tolerate missing/legacy header fields in stored metadata (alg/wrapVersion/context) during unwrap
    const expectedAlg = DEFAULT_ALG;
    const expectedWrapVersion = DEFAULT_WRAP_VERSION;
    const expectedContext = DEFAULT_CONTEXT;

    // Derive per-purpose subkey and canonical AAD
    const derivedKey = deriveAeadKey(kek);
    const aadFromHeader = encodeAAD({
      kid: expectedKid,
      kver: expectedVersion,
      alg: expectedAlg,
      wrapVersion: expectedWrapVersion,
      context: expectedContext,
    });

    const plaintext = sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
      null,
      wrapped,
      aadFromHeader,
      nonce,
      derivedKey,
    );

    sodium.memzero(derivedKey);
    sodium.memzero(aadFromHeader);
    return plaintext;
  }

  /**
   * Wrap a key using a KEK (copied from EnvelopeEncryption for consistency)
   */
  private async wrapKey(key: Uint8Array, kek: KEK): Promise<WrappedKey> {
    // Derive per-purpose subkey for AEAD
    const derivedKey = deriveAeadKey(kek);

    // Generate random nonce
    const nonce = generateUniqueNonce(kek.id, kek.version);

    // Build canonical AAD from header
    const header = buildWrapHeader(kek.id, kek.version);
    const aad = encodeAAD(header);

    const wrapped = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
      key,
      aad,
      null,
      nonce,
      derivedKey,
    );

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

  // helpers moved to ../core/aad for single source of truth

  /**
   * Validate that the new KEK version exists and is accessible
   */
  async validateKEKVersion(
    kekId: "KEK1" | "KEK2",
    version: string,
  ): Promise<boolean> {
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
        const wrappedDEKKey =
          kekToRotate === "KEK1" ? "wrappedDEK1" : "wrappedDEK2";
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
