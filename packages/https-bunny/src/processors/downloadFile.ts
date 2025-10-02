/* eslint-disable turbo/no-undeclared-env-vars */
import fs from "fs";
import path from "path";
import { getBunnyApi } from "../configs/bunny";

export const downloadFile = async (
  fileUrl: string,
  targetDir?: string,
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

    fs.writeFileSync(filePath, Buffer.from(merged));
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
