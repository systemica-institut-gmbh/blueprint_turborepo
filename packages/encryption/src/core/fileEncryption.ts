import { promises as fs } from "fs";
import { createReadStream } from "fs";

import type { Envelope } from "../types/envelope";
import { EncryptionError } from "../types/errors";
import { logger } from "../utils/logger";
import { EnvelopeEncryption } from "./envelope";

/**
 * File encryption and decryption functionality
 */
export class FileEncryption {
  private envelopeEncryption: EnvelopeEncryption;

  constructor() {
    this.envelopeEncryption = new EnvelopeEncryption();
  }

  /**
   * Initialize the file encryption module
   */
  async initialize(): Promise<void> {
    await this.envelopeEncryption.initialize();
  }

  /**
   * Encrypt a file and save the envelope
   */
  async sealFile(inputFilePath: string, outputFilePath: string): Promise<void> {
    try {
      logger.info("Encrypting file", {
        input: inputFilePath,
        output: outputFilePath,
      });

      // Check if input file exists
      await fs.access(inputFilePath);

      // For small files (< 10MB), read entire file into memory
      const stats = await fs.stat(inputFilePath);
      if (stats.size < 10 * 1024 * 1024) {
        // Small file - process in memory
        const fileData = await fs.readFile(inputFilePath);
        const envelope = await this.envelopeEncryption.seal(fileData);

        // Save envelope as JSON
        await fs.writeFile(outputFilePath, JSON.stringify(envelope, null, 2));

        logger.info("File encrypted successfully (in-memory)", {
          inputSize: stats.size,
          outputFile: outputFilePath,
        });
      } else {
        // Large file - use streaming
        await this.sealFileStream(inputFilePath, outputFilePath);
      }
    } catch (error) {
      logger.error("Failed to encrypt file", error);
      throw new EncryptionError(
        `Failed to encrypt file: ${inputFilePath}`,
        "FILE_SEAL_ERROR",
      );
    }
  }

  /**
   * Decrypt a file from an envelope
   */
  async unsealFile(
    inputFilePath: string,
    outputFilePath: string,
  ): Promise<void> {
    try {
      logger.info("Decrypting file", {
        input: inputFilePath,
        output: outputFilePath,
      });

      // Read envelope from file
      const envelopeData = await fs.readFile(inputFilePath, "utf-8");
      const envelope: Envelope = JSON.parse(envelopeData);

      // Decrypt the content
      const decryptedData = await this.envelopeEncryption.unseal(envelope);

      // Write decrypted data to output file
      await fs.writeFile(outputFilePath, decryptedData);

      logger.info("File decrypted successfully", {
        outputFile: outputFilePath,
        size: (decryptedData as any).length,
      });
    } catch (error) {
      logger.error("Failed to decrypt file", error);
      throw new EncryptionError(
        `Failed to decrypt file: ${inputFilePath}`,
        "FILE_UNSEAL_ERROR",
      );
    }
  }

  /**
   * Encrypt large files using streaming
   * Note: For XChaCha20-Poly1305, we need the entire plaintext to create the authentication tag,
   * so we'll chunk the file and encrypt each chunk separately
   */
  private async sealFileStream(
    inputFilePath: string,
    outputFilePath: string,
  ): Promise<void> {
    const CHUNK_SIZE = 1024 * 1024; // 1MB chunks
    const chunks: Envelope[] = [];

    const readStream = createReadStream(inputFilePath, {
      highWaterMark: CHUNK_SIZE,
    });

    let chunkIndex = 0;
    for await (const chunk of readStream) {
      const envelope = await this.envelopeEncryption.seal(chunk);
      envelope.metadata = {
        chunkIndex,
        chunkSize: (chunk as any).length,
        isChunked: true,
      };
      chunks.push(envelope);
      chunkIndex++;
    }

    // Create a container envelope
    const container = {
      type: "chunked-file",
      version: "1.0",
      chunks,
      totalChunks: chunks.length,
      timestamp: new Date().toISOString(),
    };

    await fs.writeFile(outputFilePath, JSON.stringify(container, null, 2));

    logger.info("Large file encrypted successfully (streaming)", {
      totalChunks: chunks.length,
      outputFile: outputFilePath,
    });
  }

  /**
   * Check if a file is encrypted by reading its header
   */
  async isEncryptedFile(filePath: string): Promise<boolean> {
    try {
      const content = await fs.readFile(filePath, {
        encoding: "utf-8",
        flag: "r",
      });
      const firstChar = content.trim()[0];

      // Check if it's JSON (envelope or chunked container)
      if (firstChar === "{") {
        try {
          const parsed = JSON.parse(content);
          return !!(parsed.ciphertext || parsed.type === "chunked-file");
        } catch {
          return false;
        }
      }

      return false;
    } catch (error) {
      logger.error("Failed to check if file is encrypted", error);
      return false;
    }
  }

  /**
   * Get metadata about an encrypted file without decrypting it
   */
  async getEncryptedFileMetadata(filePath: string): Promise<any> {
    try {
      const content = await fs.readFile(filePath, "utf-8");
      const data = JSON.parse(content);

      if (data.type === "chunked-file") {
        return {
          type: "chunked-file",
          totalChunks: data.totalChunks,
          timestamp: data.timestamp,
          version: data.version,
        };
      } else if (data.ciphertext) {
        return {
          type: "envelope",
          algorithm: data.algorithm,
          timestamp: data.timestamp,
          metadata: data.metadata,
        };
      }

      throw new Error("Not an encrypted file");
    } catch (error) {
      throw new EncryptionError(
        "Failed to read encrypted file metadata",
        "METADATA_ERROR",
      );
    }
  }
}
