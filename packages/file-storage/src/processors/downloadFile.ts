/* eslint-disable turbo/no-undeclared-env-vars */
import fs from "fs";
import path from "path";
import process from "process";
import { getBunnyApi as bunnyApi } from "../configs/bunny";
import { File as FileModel } from "../models/file";
import { unseal } from "@repo/encryption";

/**
 * Downloads a file from a given URL and saves it locally.
 *
 * @param {string} fileUrl - The URL of the file to download.
 * @param {string} [targetDir] - The directory to save the file in. Defaults to
 *   `LOCAL_FILE_STORAGE_DIR` or `frontend/public/components`.
 * @param {boolean} [autoDecrypt=true] - Whether to auto-decrypt the file. Defaults to true.
 * @returns {Promise<string>} - The local file path of the downloaded file.
 * @throws {Error} - If the file URL is missing or if there is an error downloading
 *   the file.
 */
export const downloadFile = async (
  fileUrl: string,
  targetDir?: string,
  autoDecrypt: boolean = true,
): Promise<string> => {
  const defaultLocalStoragePath =
    process.env.LOCAL_FILE_STORAGE_DIR || "/frontend/public/components";
  const downloadedDirectory = targetDir || defaultLocalStoragePath;

  if (!fileUrl) {
    throw new Error("File URL is required");
  }

  const fileName = path.basename(fileUrl);
  const filePath = path.join(downloadedDirectory, fileName);

  try {
    // Ensure target directory exists
    if (!fs.existsSync(downloadedDirectory)) {
      fs.mkdirSync(downloadedDirectory, { recursive: true });
      // created target directory
    }

    const storagePath = fileUrl
      .replace(/^https?:\/\/[^/]+\/?/i, "")
      .replace(/^\/+/, "");
    const api = bunnyApi();
    const res = await api.get(storagePath, { responseType: "stream" });
    if (res.status !== 200 || !res.data) {
      throw new Error(`Failed to download file. Status: ${res.status}`);
    }
    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      res.data.on("data", (c: Buffer) => chunks.push(c));
      res.data.on("end", resolve);
      res.data.on("error", (error: unknown) => reject(error));
    });
    // Concatenate to buffer
    const raw = Buffer.concat(chunks);

    // Try to find file record to determine if encrypted
    const record = await FileModel.findOne({ cdnUrl: fileUrl }).lean();
    let outputBuffer = raw;
    if (record?.isEncrypted && record.envelope && autoDecrypt) {
      const env = record.envelope as Record<string, unknown>;
      // Replace ciphertext with downloaded content for unseal
      const merged = {
        ...(env as Record<string, unknown>),
        ciphertext: raw.toString("base64"),
      };
      const decrypted = await unseal(merged as unknown);
      const decryptedBuffer = Buffer.isBuffer(decrypted)
        ? Buffer.from(decrypted)
        : Buffer.from(decrypted as Buffer | string);
      outputBuffer = decryptedBuffer;
    }
    // Write decrypted (or raw) data to disk
    fs.writeFileSync(filePath, outputBuffer);
    return filePath;
  } catch (error) {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    throw error;
  }
};
