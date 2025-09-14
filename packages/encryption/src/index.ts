import { EnvelopeEncryption } from "./core/envelope";
import { FileEncryption } from "./core/fileEncryption";
import { Envelope } from "./types/index";
import { logger } from "./utils/logger";

// Initialize singleton instances
const envelopeEncryption = new EnvelopeEncryption();
const fileEncryption = new FileEncryption();

// Track initialization
let initialized = false;

/**
 * Initialize the encryption library
 */
async function ensureInitialized(): Promise<void> {
  if (!initialized) {
    await envelopeEncryption.initialize();
    await fileEncryption.initialize();
    initialized = true;
    logger.info("@rrfo/encryption library initialized");
  }
}

/**
 * Seal (encrypt) data using envelope encryption
 * @param plaintext - The data to encrypt (Buffer, string, or object)
 * @returns Encrypted envelope
 */
export async function seal(
  plaintext: Buffer | string | object,
): Promise<Envelope> {
  await ensureInitialized();
  return envelopeEncryption.seal(plaintext);
}

/**
 * Unseal (decrypt) data from an envelope
 * @param envelope - The encrypted envelope
 * @returns Decrypted data
 */
export async function unseal(envelope: Envelope): Promise<Buffer | string> {
  await ensureInitialized();
  return envelopeEncryption.unseal(envelope);
}

/**
 * Seal a buffer
 * @param input - Buffer to encrypt
 * @returns Encrypted envelope
 */
export async function sealBuffer(input: Buffer): Promise<Envelope> {
  await ensureInitialized();
  return envelopeEncryption.sealBuffer(input);
}

/**
 * Unseal to buffer
 * @param envelope - The encrypted envelope
 * @returns Decrypted buffer
 */
export async function unsealBuffer(envelope: Envelope): Promise<Buffer> {
  await ensureInitialized();
  return envelopeEncryption.unsealBuffer(envelope);
}

/**
 * Encrypt a file
 * @param inputFilePath - Path to file to encrypt
 * @param outputFilePath - Path to save encrypted file
 */
export async function sealFile(
  inputFilePath: string,
  outputFilePath: string,
): Promise<void> {
  await ensureInitialized();
  return fileEncryption.sealFile(inputFilePath, outputFilePath);
}

/**
 * Decrypt a file
 * @param inputFilePath - Path to encrypted file
 * @param outputFilePath - Path to save decrypted file
 */
export async function unsealFile(
  inputFilePath: string,
  outputFilePath: string,
): Promise<void> {
  await ensureInitialized();
  return fileEncryption.unsealFile(inputFilePath, outputFilePath);
}

// Export types
export * from "./types/index";

// Export Mongoose plugin
export { applyEncryption } from "./mongoose/plugin";

// Export key management utilities
export { KeyManager } from "./keyManagement/keyManager";
export { PepperManager } from "./keyManagement/pepperManager";

// Export rewrapping service (avoid exporting interfaces as runtime values)
export { RewrappingService } from "./keyManagement/rewrappingService";
export type {
  RewrappingJobConfig,
  RewrappingStats,
} from "./keyManagement/rewrappingService";

// Export utilities
export { getConfig, validateConfig } from "./utils/config";
export { logger } from "./utils/logger";
export { hashWithPepper, verifyHash as verifyWithPepper } from "./utils/argon2";
