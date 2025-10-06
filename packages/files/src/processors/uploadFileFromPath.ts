import fs from "fs/promises";
import { getBunnyApi as bunnyApi, getBunnyPullBaseUrl } from "../configs/bunny";
import path from "path";
import { fileTypeFromBuffer } from "file-type";
import { seal } from "@repo/encryption";
import { File as FileModel, FileProvider } from "../models/file";
import type { File as FileDoc } from "../models/file";

/**
 * Uploads a local file to Bunny Storage using axios client.
 * Returns the Bunny Storage URL of the uploaded object.
 */
export const uploadFileFromPath = async (
  filepath: string,
  pathname: string,
  options?: {
    extension?: string;
    mime?: string;
    encrypt?: boolean;
    uploader?: { id: unknown; model: "User" | "Client" };
  },
): Promise<FileDoc> => {
  if (!(await fs.exists(filepath))) {
    throw new Error(`File does not exist: ${filepath}`);
  }

  const fileHandle = await fs.open(filepath, "r");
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
          .catch(() => ({ bytesRead: 0 }) as { bytesRead: number });
        if (bytes && bytes.bytesRead > 0) {
          const detected = await fileTypeFromBuffer(peek).catch(
            () => undefined,
          );
          ext = detected?.ext;
        }
      }
      if (ext) pathWithExt = `${normalizedPath}.${ext}`;
    }

    // Read full file to Buffer to optionally encrypt
    const fileBuf = await fs.readFile(filepath);
    let payload = fileBuf;
    let envelope: Record<string, unknown> | undefined;
    if (options?.encrypt) {
      const env = await seal(fileBuf);
      envelope = env;
      payload = Buffer.from(env.ciphertext, "base64");
    }

    const api = bunnyApi();
    const response = await api.put(pathWithExt, payload, {
      headers: { "Content-Type": "application/octet-stream" },
      maxBodyLength: Infinity,
    });
    if (response.status === 201) {
      const pullBase = getBunnyPullBaseUrl();
      const cdnUrl = `${pullBase}/${pathWithExt}`;
      const stat = await fs.stat(filepath);
      const ext = path.extname(pathWithExt).replace(/^\./, "");
      const uploader = options?.uploader;
      const created = await FileModel.create({
        uploader: uploader?.id,
        uploaderModel: uploader?.model,
        provider: FileProvider.BUNNY,
        type: ext || options?.mime || "",
        mimetype: options?.mime || "application/octet-stream",
        size: stat.size,
        path: pathWithExt,
        filename: path.basename(pathWithExt),
        alt: undefined,
        cdnUrl,
        isEncrypted: !!options?.encrypt,
        envelope: envelope || undefined,
      } as unknown);
      return created.toObject() as unknown as FileDoc;
    }
    throw new Error(`Failed to upload. Status: ${response.status}`);
  } finally {
    await fileHandle.close();
  }
};
