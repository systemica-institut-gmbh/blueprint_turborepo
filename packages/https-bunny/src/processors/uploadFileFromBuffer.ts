import { getBunnyApi, getBunnyPullBaseUrl } from "../configs/bunny";
import path from "path";
import { fileTypeFromBuffer } from "file-type";
import type { RequestConfig } from "@repo/https";

export const uploadFileFromBuffer = async (
  buffer: Buffer,
  pathname: string,
  options?: {
    extension?: string;
    mime?: string;
  },
): Promise<{
  cdnUrl: string;
  path: string;
  filename: string;
  size: number;
  mimetype: string;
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

  // Upload payload as-is (no encryption)
  const payload = buffer;

  const response = await api.put(pathWithExt, payload, {
    headers: { "Content-Type": options?.mime || "application/octet-stream" },
    // bun fetch handles large bodies; keep parity with file-storage intent
  } as Omit<RequestConfig, "url" | "method" | "data">);

  if (response.status === 201) {
    const pullBase = getBunnyPullBaseUrl();
    const cdnUrl = `${pullBase}/${pathWithExt}`;
    return {
      cdnUrl,
      path: pathWithExt,
      filename: path.basename(pathWithExt),
      size: buffer.length,
      mimetype: options?.mime || "application/octet-stream",
    };
  }
  throw new Error(`Failed to upload. Status: ${response.status}`);
};
