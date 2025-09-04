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
      if (error instanceof EncryptionError) throw error;

      logger.error("Failed to unseal data", error);
      throw new EncryptionError("Failed to decrypt data", "UNSEAL_ERROR");
    }
  }

  /**
   * Wrap a key using a KEK
   */
  private async wrapKey(key: Uint8Array, kek: KEK): Promise<WrappedKey> {
    // Generate random nonce for key wrapping
    const nonce = sodium.randombytes_buf(sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES);

    // Wrap the key
    const aad = sodium.from_string(`kid=${kek.id};kver=${kek.version}`);
    const wrapped = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
      key,
      aad, // Bind KEK id/version as AAD
      null, // No secret nonce
      nonce,
      kek.key,
    );

    return {
      data: sodium.to_base64(wrapped, sodium.base64_variants.ORIGINAL),
      kekVersion: kek.version,
      nonce: sodium.to_base64(nonce, sodium.base64_variants.ORIGINAL),
      kid: kek.id,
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
    if (!expectedKid) {
      throw new EncryptionError("Missing KEK id in wrapped key", "MISSING_KID");
    }
    if (kek.id !== expectedKid) {
      throw new EncryptionError(`KEK id mismatch: expected ${expectedKid}, got ${kek.id}`, "KEK_ID_MISMATCH");
    }
    if (kek.version !== expectedVersion) {
      throw new EncryptionError(
        `KEK version mismatch: expected ${expectedVersion}, got ${kek.version}`,
        "KEK_VERSION_MISMATCH",
      );
    }

    // Derive AAD from header (kid,kver)
    const aadFromHeader = sodium.from_string(`kid=${expectedKid};kver=${expectedVersion}`);

    return sodium.crypto_aead_xchacha20poly1305_ietf_decrypt(
      null, // No secret nonce
      wrapped,
      aadFromHeader, // AAD bound at wrap-time
      nonce,
      kek.key,
    );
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
