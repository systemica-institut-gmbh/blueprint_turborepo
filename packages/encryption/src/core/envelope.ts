import sodium from "libsodium-wrappers";
import { Envelope, WrappedKey, KEK, EncryptionError } from "../types/index";
import { KeyManager } from "../keyManagement/keyManager";
import { logger } from "../utils/logger";

/**
 * Core envelope encryption implementation using XChaCha20-Poly1305
 */
export class EnvelopeEncryption {
  private keyManager: KeyManager;

  constructor() {
    this.keyManager = KeyManager.getInstance();
  }

  /**
   * Initialize sodium library
   */
  async initialize(): Promise<void> {
    await sodium.ready;
    await this.keyManager.initialize();
  }

  /**
   * Seal (encrypt) data using envelope encryption
   */
  async seal(plaintext: Buffer | string | object): Promise<Envelope> {
    try {
      // Convert input to buffer
      const data = this.toBuffer(plaintext);

      // Generate a random DEK for this encryption
      const dek = sodium.crypto_aead_xchacha20poly1305_ietf_keygen();

      // Generate random nonce for data encryption
      const nonce = sodium.randombytes_buf(sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES);

      // Encrypt the data with the DEK
      const ciphertext = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
        data,
        null, // No additional data
        null, // No secret nonce
        nonce,
        dek,
      );

      // Get current KEKs
      const kek1 = await this.keyManager.getKEK("KEK1");
      const kek2 = await this.keyManager.getKEK("KEK2");

      // Wrap the DEK with both KEKs
      const wrappedDEK1 = await this.wrapKey(dek, kek1);
      const wrappedDEK2 = await this.wrapKey(dek, kek2);

      // Create envelope
      const envelope: Envelope = {
        ciphertext: sodium.to_base64(new Uint8Array([...nonce, ...ciphertext]), sodium.base64_variants.ORIGINAL),
        algorithm: "XChaCha20-Poly1305",
        wrappedDEK1,
        wrappedDEK2,
        timestamp: new Date().toISOString(),
      };

      // Clear DEK from memory
      sodium.memzero(dek);

      logger.debug("Data sealed successfully", {
        ciphertextLength: ciphertext.length,
        kek1Version: kek1.version,
        kek2Version: kek2.version,
      });

      return envelope;
    } catch (error) {
      logger.error("Failed to seal data", error);
      throw new EncryptionError("Failed to encrypt data", "SEAL_ERROR");
    }
  }

  /**
   * Unseal (decrypt) data from envelope
   */
  async unseal(envelope: Envelope): Promise<Buffer | string> {
    try {
      // Validate envelope
      this.validateEnvelope(envelope);

      // Decode ciphertext and extract nonce
      const combined = sodium.from_base64(envelope.ciphertext, sodium.base64_variants.ORIGINAL);
      const nonce = combined.slice(0, sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES);
      const ciphertext = combined.slice(sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES);

      // Try to unwrap DEK with KEK1 first
      let dek: Uint8Array | null = null;
      let usedKEK: string | null = null;

      try {
        const kid1 = envelope.wrappedDEK1.kid;
        if (!kid1) {
          throw new EncryptionError("Missing KEK id in wrappedDEK1", "MISSING_KID");
        }
        const kek1 = await this.keyManager.getKEK(kid1, envelope.wrappedDEK1.kekVersion);
        dek = await this.unwrapKey(envelope.wrappedDEK1, kek1);
        usedKEK = kid1;
      } catch (error) {
        logger.warn("Failed to unwrap with KEK1, trying KEK2", error);

        // Try KEK2
        try {
          const kid2 = envelope.wrappedDEK2.kid;
          if (!kid2) {
            throw new EncryptionError("Missing KEK id in wrappedDEK2", "MISSING_KID");
          }
          const kek2 = await this.keyManager.getKEK(kid2, envelope.wrappedDEK2.kekVersion);
          dek = await this.unwrapKey(envelope.wrappedDEK2, kek2);
          usedKEK = kid2;
        } catch (error2) {
          logger.error("Failed to unwrap with both KEKs", error2);
          throw new EncryptionError("Failed to unwrap DEK with either KEK", "UNWRAP_ERROR");
        }
      }

      if (!dek) {
        throw new EncryptionError("No DEK available", "NO_DEK");
      }

      // Decrypt the data
      const plaintext = sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
        null, // No secret nonce
        ciphertext,
        null, // No additional data
        nonce,
        dek,
      );

      // Clear DEK from memory
      sodium.memzero(dek);

      logger.debug("Data unsealed successfully", {
        usedKEK,
        plaintextLength: plaintext.length,
      });

      return Buffer.from(plaintext);
    } catch (error) {
      // Uniform external error to avoid leaking details; specifics are in logs
      logger.error("Failed to unseal data", error);
      throw new EncryptionError("Failed to decrypt data", "UNSEAL_ERROR");
    }
  }

  /**
   * Wrap a key using a KEK
   */
  private async wrapKey(key: Uint8Array, kek: KEK): Promise<WrappedKey> {
    // Derive per-purpose subkey for AEAD (domain separation)
    const derivedKey = this.deriveAeadKey(kek);

    // Generate random nonce for key wrapping with reuse guard
    const nonce = this.generateUniqueNonce(kek.id, kek.version);

    // Build canonical AAD from self-describing header
    const header = this.buildWrapHeader(kek.id, kek.version);
    const aad = this.encodeAAD(header);

    // Wrap the key using derived subkey
    const wrapped = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(key, aad, null, nonce, derivedKey);

    // Zero sensitive buffers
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

  /**
   * Unwrap a key using a KEK
   */
  private async unwrapKey(wrappedKey: WrappedKey, kek: KEK): Promise<Uint8Array> {
    const wrapped = sodium.from_base64(wrappedKey.data, sodium.base64_variants.ORIGINAL);
    const nonce = sodium.from_base64(wrappedKey.nonce, sodium.base64_variants.ORIGINAL);
    const expectedKid = wrappedKey.kid;
    const expectedVersion = wrappedKey.kekVersion;

    // Explicit verification: KEK must match header before decrypt
    if (!expectedKid) throw new EncryptionError("Missing KEK id in wrapped key", "MISSING_KID");
    if (kek.id !== expectedKid) {
      throw new EncryptionError(`KEK id mismatch: expected ${expectedKid}, got ${kek.id}`, "KEK_ID_MISMATCH");
    }
    if (kek.version !== expectedVersion) {
      throw new EncryptionError(
        `KEK version mismatch: expected ${expectedVersion}, got ${kek.version}`,
        "KEK_VERSION_MISMATCH",
      );
    }

    // Verify self-describing header fields
    const expectedAlg = "XChaCha20-Poly1305";
    const expectedWrapVersion = "v1";
    const expectedContext = "KWv1AEAD";
    if (wrappedKey.alg !== expectedAlg) {
      throw new EncryptionError(`Algorithm mismatch: expected ${expectedAlg}, got ${wrappedKey.alg}`, "WRAP_ALG_MISMATCH");
    }
    if (wrappedKey.wrapVersion !== expectedWrapVersion) {
      throw new EncryptionError(
        `Wrap version mismatch: expected ${expectedWrapVersion}, got ${wrappedKey.wrapVersion}`,
        "WRAP_VERSION_MISMATCH",
      );
    }
    if (wrappedKey.context && wrappedKey.context !== expectedContext) {
      throw new EncryptionError(
        `Context mismatch: expected ${expectedContext}, got ${wrappedKey.context}`,
        "WRAP_CONTEXT_MISMATCH",
      );
    }

    // Derive subkey and canonical AAD from header
    const derivedKey = this.deriveAeadKey(kek);
    const aadFromHeader = this.encodeAAD({
      kid: expectedKid,
      kver: expectedVersion,
      alg: expectedAlg,
      wrapVersion: expectedWrapVersion,
      context: expectedContext,
    });

    const plaintext = sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
      null, // No secret nonce
      wrapped,
      aadFromHeader, // AAD bound at wrap-time
      nonce,
      derivedKey,
    );

    // Zero sensitive buffers
    sodium.memzero(derivedKey);
    sodium.memzero(aadFromHeader);

    return plaintext;
  }

  // --- Internal helpers ---

  private buildWrapHeader(
    kid: string,
    kver: string,
  ): {
    kid: string;
    kver: string;
    alg: string;
    wrapVersion: string;
    context: string;
  } {
    return {
      kid,
      kver,
      alg: "XChaCha20-Poly1305",
      wrapVersion: "v1",
      context: "KWv1AEAD",
    };
  }

  private encodeAAD(header: { kid: string; kver: string; alg: string; wrapVersion: string; context: string }): Uint8Array {
    // Simple canonical TLV: [tag:1][len:2 big-endian][value]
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
    return sodium.crypto_kdf_derive_from_key(
      subkeyLen,
      subkeyId,
      "KWv1AEAD", // 8-byte context
      kek.key,
    );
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
      if (!EnvelopeEncryption.usedNonces.has(key)) {
        EnvelopeEncryption.usedNonces.add(key);
        return nonce;
      }
    }
    // Extremely unlikely fallback
    logger.warn("Potential nonce reuse detected, regenerating");
    return sodium.randombytes_buf(sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES);
  }

  /**
   * Convert input to buffer
   */
  private toBuffer(input: Buffer | string | object): Uint8Array {
    if (Buffer.isBuffer(input)) {
      return new Uint8Array(input);
    } else if (typeof input === "string") {
      return sodium.from_string(input);
    } else {
      return sodium.from_string(JSON.stringify(input));
    }
  }

  /**
   * Validate envelope structure
   */
  private validateEnvelope(envelope: Envelope): void {
    if (!envelope.ciphertext || !envelope.wrappedDEK1 || !envelope.wrappedDEK2) {
      throw new EncryptionError("Invalid envelope structure", "INVALID_ENVELOPE");
    }

    if (envelope.algorithm !== "XChaCha20-Poly1305") {
      throw new EncryptionError(`Unsupported algorithm: ${envelope.algorithm}`, "UNSUPPORTED_ALGORITHM");
    }
  }

  /**
   * Seal a buffer
   */
  async sealBuffer(input: Buffer): Promise<Envelope> {
    return this.seal(input);
  }

  /**
   * Unseal to buffer
   */
  async unsealBuffer(envelope: Envelope): Promise<Buffer> {
    const result = await this.unseal(envelope);
    return Buffer.isBuffer(result) ? result : Buffer.from(result);
  }
}
