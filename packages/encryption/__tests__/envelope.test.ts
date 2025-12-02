import { beforeAll, describe, expect, test } from "bun:test";
import sodium from "libsodium-wrappers";

import { Envelope } from "../src/types";

// Create a mock environment setup
const setupMockEnvironment = async () => {
  await sodium.ready;
  // Mock development environment with keys
  process.env.USE_ENV_KEYS = "true";
  process.env.KEK1_ENV = sodium.to_base64(
    sodium.crypto_aead_xchacha20poly1305_ietf_keygen(),
    sodium.base64_variants.ORIGINAL,
  );
  process.env.KEK1_VERSION_ENV = "v1";
  process.env.KEK2_ENV = sodium.to_base64(
    sodium.crypto_aead_xchacha20poly1305_ietf_keygen(),
    sodium.base64_variants.ORIGINAL,
  );
  process.env.KEK2_VERSION_ENV = "v1";
};

// Import after setting up environment
let seal: any, unseal: any, sealBuffer: any, unsealBuffer: any;

beforeAll(async () => {
  await setupMockEnvironment();
  const module = await import("../src/index");
  seal = module.seal;
  unseal = module.unseal;
  sealBuffer = module.sealBuffer;
  unsealBuffer = module.unsealBuffer;
});

describe("Envelope Encryption", () => {
  describe("seal/unseal", () => {
    test("should encrypt and decrypt a string", async () => {
      const plaintext = "Hello, world!";

      const envelope = await seal(plaintext);

      expect(envelope).toHaveProperty("ciphertext");
      expect(envelope).toHaveProperty("algorithm", "XChaCha20-Poly1305");
      expect(envelope).toHaveProperty("wrappedDEK1");
      expect(envelope).toHaveProperty("wrappedDEK2");
      expect(envelope).toHaveProperty("timestamp");

      const decrypted = await unseal(envelope);
      expect(decrypted.toString()).toBe(plaintext);
    });

    test("should encrypt and decrypt an object", async () => {
      const plainObject = {
        name: "John Doe",
        age: 30,
        email: "john@example.com",
      };

      const envelope = await seal(plainObject);
      const decrypted = await unseal(envelope);

      expect(JSON.parse(decrypted.toString())).toEqual(plainObject);
    });

    test("should encrypt and decrypt a buffer", async () => {
      const buffer = Buffer.from("Binary data here", "utf-8");

      const envelope = await sealBuffer(buffer);
      const decrypted = await unsealBuffer(envelope);

      expect(Buffer.compare(buffer, decrypted)).toBe(0);
    });

    test("should produce different ciphertexts for same plaintext", async () => {
      const plaintext = "Same data";

      const envelope1 = await seal(plaintext);
      const envelope2 = await seal(plaintext);

      expect(envelope1.ciphertext).not.toBe(envelope2.ciphertext);
    });

    test("should handle encrypting nothing (empty string and empty buffer)", async () => {
      const emptyStr = "";
      const envStr = await seal(emptyStr);
      const outStr = await unseal(envStr);
      expect(outStr.toString()).toBe(emptyStr);

      const emptyBuf = Buffer.alloc(0);
      const envBuf = await sealBuffer(emptyBuf);
      const outBuf = await unsealBuffer(envBuf);
      expect(Buffer.compare(outBuf, emptyBuf)).toBe(0);
    });

    test("should encrypt and decrypt very large payloads (8MB)", async () => {
      const size = 8 * 1024 * 1024; // 8MB
      const large = Buffer.alloc(size, 0x61); // 'a'
      const env = await sealBuffer(large);
      const out = await unsealBuffer(env);
      expect(out.length).toBe(size);
      expect(Buffer.compare(out, large)).toBe(0);
    });

    test("attempting to encrypt already encrypted-looking data still works and remains distinct each time", async () => {
      const plaintext = "double-encrypt-test";
      const first = await seal(plaintext);
      // "Encrypt again" by sealing the base64 ciphertext string
      const second = await seal(first.ciphertext);
      expect(second.ciphertext).not.toBe(first.ciphertext);

      // Unseal in reverse: second -> original ciphertext string. Then, decrypt that to original plaintext
      const innerCiphertext = await unseal(second);
      expect(innerCiphertext.toString()).toBe(first.ciphertext);
      const recovered = await unseal({ ...first });
      expect(recovered.toString()).toBe(plaintext);
    });
  });

  describe("error handling", () => {
    test("should handle invalid envelope structure", async () => {
      const invalidEnvelope = {
        ciphertext: "invalid",
        algorithm: "XChaCha20-Poly1305",
        // Missing wrappedDEK1 and wrappedDEK2
      } as Envelope;

      await expect(unseal(invalidEnvelope)).rejects.toThrow(
        "Failed to decrypt data",
      );
    });

    test("should handle unsupported algorithm", async () => {
      const envelope = {
        ciphertext: "test",
        algorithm: "AES-256-GCM",
        wrappedDEK1: { data: "test", kekVersion: "v1", nonce: "test" },
        wrappedDEK2: { data: "test", kekVersion: "v1", nonce: "test" },
        timestamp: new Date().toISOString(),
      } as any;

      await expect(unseal(envelope)).rejects.toThrow("Failed to decrypt data");
    });

    test("should handle corrupted ciphertext", async () => {
      // First create a valid envelope
      const plaintext = "test data";
      const validEnvelope = await seal(plaintext);

      // Corrupt the ciphertext
      const corruptedEnvelope = {
        ...validEnvelope,
        ciphertext: "corrupted" + validEnvelope.ciphertext.substring(9),
      };

      await expect(unseal(corruptedEnvelope)).rejects.toThrow();
    });
  });
});
