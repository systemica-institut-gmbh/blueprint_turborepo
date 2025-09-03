import fs from "fs/promises";
import { bunnyApi, getBunnyPullBaseUrl } from "../configs";
import path from "path";
import { fileTypeFromBuffer } from "file-type";

/**
 * Uploads a local file to Bunny Storage using axios client.
 * Returns the Bunny Storage URL of the uploaded object.
 */
export const uploadFileProcessor = async (
  filepath: string,
  pathname: string,
  options?: { extension?: string; mime?: string },
): Promise<string> => {
  if (!(await fs.exists(filepath))) {
    throw new Error(`File does not exist: ${filepath}`);
  }

  const fileHandle = await fs.open(filepath, "r");
  const fileStream = fileHandle.createReadStream();
  const normalizedPath = pathname.replace(/^\/+/, "");

  try {
    // Prepare path with extension if needed
    let pathWithExt = normalizedPath;
    if (path.extname(normalizedPath) === "") {
      let ext = options?.extension;
      if (!ext) {
        // Peek small buffer to detect type
        const peek = Buffer.alloc(4100);
        const bytes = await fileHandle
          .read(peek, 0, 4100, 0)
          .catch(() => ({ bytesRead: 0 }) as any);
        if (bytes && (bytes as any).bytesRead > 0) {
          const detected = await fileTypeFromBuffer(peek).catch(
            () => undefined,
          );
          ext = detected?.ext;
        }
      }
      if (ext) pathWithExt = `${normalizedPath}.${ext}`;
    }

    const api = bunnyApi();
    const response = await api.put(pathWithExt, fileStream, {
      headers: { "Content-Type": "application/octet-stream" },
      maxBodyLength: Infinity,
    });
    if (response.status === 201) {
      const pullBase = getBunnyPullBaseUrl();
      return `${pullBase}/${pathWithExt}`;
    }
    throw new Error(`Failed to upload. Status: ${response.status}`);
  } finally {
    await fileHandle.close();
  }
};
