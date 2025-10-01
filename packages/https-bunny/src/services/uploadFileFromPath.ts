import fs from "fs/promises";
import path from "path";
import { fileTypeFromBuffer } from "file-type";
// import { seal } from "@repo/encryption";
import { getBunnyApi, getBunnyPullBaseUrl } from "../configs/bunny";

export const uploadFileFromPath = async (
  filepath: string,
  pathname: string,
  options?: {
    extension?: string;
    mime?: string;
    encrypt?: boolean;
  },
): Promise<{
  cdnUrl: string;
  path: string;
  filename: string;
  size: number;
  mimetype: string;
  isEncrypted: boolean;
  envelope?: Record<string, unknown>;
}> => {
  if (!(await fs.exists(filepath))) {
    throw new Error(`File does not exist: ${filepath}`);
  }

  const normalizedPath = pathname.replace(/^\/+/, "");

  // Prepare path with extension if needed
  let pathWithExt = normalizedPath;
  if (path.extname(normalizedPath) === "") {
    let ext = options?.extension;
    if (!ext) {
      // Peek small buffer to detect type
      const peek = await fs.readFile(filepath).catch(() => Buffer.alloc(0));
      if (peek.length > 0) {
        const detected = await fileTypeFromBuffer(peek).catch(() => undefined);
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
    // Removable once encryption is properly setup
    const { seal } = await import("@repo/encryption");
    const env = await seal(fileBuf);
    envelope = env as unknown as Record<string, unknown>;
    payload = Buffer.from((env as any).ciphertext, "base64");
  }

  const api = getBunnyApi();
  const response = await api.put(pathWithExt, payload, {
    headers: { "Content-Type": options?.mime || "application/octet-stream" },
  } as any);

  if (response.status === 201) {
    const pullBase = getBunnyPullBaseUrl();
    const cdnUrl = `${pullBase}/${pathWithExt}`;
    const stat = await fs.stat(filepath);
    const ext = path.extname(pathWithExt).replace(/^\./, "");
    return {
      cdnUrl,
      path: pathWithExt,
      filename: path.basename(pathWithExt),
      size: stat.size,
      mimetype: options?.mime || "application/octet-stream",
      isEncrypted: !!options?.encrypt,
      envelope,
    };
  }
  throw new Error(`Failed to upload. Status: ${response.status}`);
};
