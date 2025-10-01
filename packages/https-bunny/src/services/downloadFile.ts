/* eslint-disable turbo/no-undeclared-env-vars */
import fs from "fs";
import path from "path";
import { getBunnyApi } from "../configs/bunny";
// import { unseal } from "@repo/encryption";

export const downloadFile = async (
  fileUrl: string,
  targetDir?: string,
  autoDecrypt: boolean = true,
  options?: { envelope?: Record<string, unknown> },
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
    if (!fs.existsSync(downloadedDirectory)) {
      fs.mkdirSync(downloadedDirectory, { recursive: true });
    }

    // Normalize to storage path: strip protocol+host if present, then leading slashes
    const storagePath = fileUrl
      .replace(/^https?:\/\/[^/]+\/?/i, "")
      .replace(/^\/+/, "");

    const api = getBunnyApi();
    const res = await api.request({
      url: storagePath,
      method: "GET",
      raw: true,
      validateStatus: (s) => s === 200,
    });
    if (!res.body) throw new Error("Failed to download file: empty body");

    // Read stream into a single Buffer
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    let total = 0;
    for (const c of chunks) total += c.byteLength;
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }

    let outputBuffer = Buffer.from(merged);
    if (autoDecrypt && options?.envelope) {
      // Removable once encryption is properly setup
      const { unseal } = await import("@repo/encryption");
      const mergedEnv = {
        ...(options.envelope as Record<string, unknown>),
        ciphertext: outputBuffer.toString("base64"),
      };
      const decrypted = await unseal(mergedEnv as unknown);
      outputBuffer = Buffer.isBuffer(decrypted)
        ? Buffer.from(decrypted)
        : Buffer.from(decrypted as Buffer | string);
    }

    fs.writeFileSync(filePath, outputBuffer);
    return filePath;
  } catch (error) {
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {}
    }
    throw error;
  }
};
