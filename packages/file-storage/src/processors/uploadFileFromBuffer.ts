import { getBunnyApi as bunnyApi, getBunnyPullBaseUrl } from "../configs/bunny";
import path from "path";
import { fileTypeFromBuffer } from "file-type";
import { seal } from "@repo/encryption";
import { File as FileModel, FileProvider } from "../models/file";
import type { File as FileDoc } from "../models/file";

/**
 * Uploads a buffer to Bunny Storage using axios client.
 * Returns the Bunny Storage URL of the uploaded object.
 */
export const uploadFileFromBuffer = async (
  buffer: Buffer,
  pathname: string,
  options?: {
    extension?: string;
    mime?: string;
    encrypt?: boolean;
    uploader?: { id: unknown; model: "User" | "Client" };
  },
): Promise<FileDoc> => {
  const normalizedPath = pathname.replace(/^\/+/, "");
  // Determine extension if missing
  let finalExt = options?.extension;
  if (!finalExt) {
    const detected = await fileTypeFromBuffer(buffer).catch(() => undefined);
    finalExt = detected?.ext;
  }
  const needsExt = path.extname(normalizedPath) === "" && finalExt;
  const pathWithExt = needsExt
    ? `${normalizedPath}.${finalExt}`
    : normalizedPath;
  const api = bunnyApi();
  // Optionally encrypt before upload
  let payload = buffer;
  let envelope: Record<string, unknown> | undefined;
  if (options?.encrypt) {
    const env = await seal(buffer);
    envelope = env;
    payload = Buffer.from(envelope.ciphertext, "base64");
  }

  const response = await api.put(pathWithExt, payload, {
    headers: { "Content-Type": "application/octet-stream" },
    maxBodyLength: Infinity,
  });

  if (response.status === 201) {
    const pullBase = getBunnyPullBaseUrl();
    const cdnUrl = `${pullBase}/${pathWithExt}`;
    // Persist file record
    const uploader = options?.uploader;
    const created = await FileModel.create({
      uploader: uploader?.id,
      uploaderModel: uploader?.model,
      provider: FileProvider.BUNNY,
      type: finalExt || options?.mime || "",
      mimetype: options?.mime || "application/octet-stream",
      size: buffer.length,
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
};
