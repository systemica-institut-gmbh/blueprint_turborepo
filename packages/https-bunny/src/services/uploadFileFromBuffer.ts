import { getBunnyApi, getBunnyPullBaseUrl } from "../configs/bunny";
import path from "path";
import { fileTypeFromBuffer } from "file-type";
// import { seal } from "@repo/encryption";

export const uploadFileFromBuffer = async (
  buffer: Buffer,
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

  const api = getBunnyApi();

  // Optionally encrypt before upload
  let payload = buffer;
  let envelope: Record<string, unknown> | undefined;
  if (options?.encrypt) {
    // Removable once encryption is properly setup
    const { seal } = await import("@repo/encryption");
    const env = await seal(buffer);
    envelope = env as unknown as Record<string, unknown>;
    payload = Buffer.from((env as any).ciphertext, "base64");
  }

  const response = await api.put(pathWithExt, payload, {
    headers: { "Content-Type": options?.mime || "application/octet-stream" },
    // bun fetch handles large bodies; keep parity with file-storage intent
  } as any);

  if (response.status === 201) {
    const pullBase = getBunnyPullBaseUrl();
    const cdnUrl = `${pullBase}/${pathWithExt}`;
    return {
      cdnUrl,
      path: pathWithExt,
      filename: path.basename(pathWithExt),
      size: buffer.length,
      mimetype: options?.mime || "application/octet-stream",
      isEncrypted: !!options?.encrypt,
      envelope,
    };
  }
  throw new Error(`Failed to upload. Status: ${response.status}`);
};
