import fs from "fs";
import path from "path";
import process from "process";
import {
  createBunnyApi,
  getBunnyPullBaseUrl,
  type BunnyApi,
  type DownloadFileInput,
} from "@repo/https-bunny";
import { File as FileModel } from "../models/file";
import { unseal, type Envelope } from "@repo/encryption";
import { stripUrlSearchAndHash } from "../utils/storage";

export interface DownloadFileOptions {
  bunnyApi?: BunnyApi;
  pullBaseResolver?: () => string;
}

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
  options: DownloadFileOptions = {},
): Promise<string> => {
  const defaultLocalStoragePath =
    process.env.LOCAL_FILE_STORAGE_DIR || "/frontend/public/components";
  const downloadedDirectory = targetDir || defaultLocalStoragePath;
  const bunny = options.bunnyApi ?? createBunnyApi();
  const resolvePullBase = options.pullBaseResolver ?? getBunnyPullBaseUrl;

  if (!fileUrl) {
    throw new Error("File URL is required");
  }

  const sanitizedUrl = sanitizeFileUrl(fileUrl);
  const fileName = path.basename(sanitizedUrl);
  const filePath = path.join(downloadedDirectory, fileName);

  try {
    // Ensure target directory exists
    if (!fs.existsSync(downloadedDirectory)) {
      fs.mkdirSync(downloadedDirectory, { recursive: true });
      // created target directory
    }

    const pullBase = resolvePullBase();
    const normalizedKey = normalizeStoragePath(fileUrl, pullBase);
    const relativePath = normalizedKey;
    const res = await bunny.downloadFile<ArrayBuffer>({
      key: relativePath,
      raw: true,
    } satisfies DownloadFileInput & { raw: true });
    if (!(res instanceof Response)) {
      throw new Error(
        "Expected raw download response to be a Response instance",
      );
    }
    if (!res.ok) {
      throw new Error(`Failed to download file. Status: ${res.status}`);
    }
    const raw = Buffer.from(await res.arrayBuffer());

    // Try to find file record to determine if encrypted
    const record = await FileModel.findOne({ path: normalizedKey }).lean();
    let outputBuffer = raw;
    if (record?.isEncrypted && record.envelope && autoDecrypt) {
      const env = record.envelope as Envelope;
      // Replace ciphertext with downloaded content for unseal
      const merged = {
        ...env,
        ciphertext: raw.toString("base64"),
      };
      const decrypted = await unseal(merged);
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

function normalizeStoragePath(fileUrl: string, pullBase: string): string {
  const sanitizedUrl = sanitizeFileUrl(fileUrl);
  const normalizedBase = pullBase.replace(/\/?$/, "");
  const withoutBase = sanitizedUrl.startsWith(normalizedBase)
    ? sanitizedUrl.slice(normalizedBase.length)
    : sanitizedUrl.replace(/^https?:\/\/[^/]+/i, "");
  return withoutBase.replace(/^\/+/, "");
}

function sanitizeFileUrl(fileUrl: string): string {
  try {
    const url = new URL(fileUrl);
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return stripUrlSearchAndHash(fileUrl);
  }
}
