import { bunnyApi, getBunnyPullBaseUrl } from "../configs";
import path from "path";
import { fileTypeFromBuffer } from "file-type";

/**
 * Uploads a buffer to Bunny Storage using axios client.
 * Returns the Bunny Storage URL of the uploaded object.
 */
export const uploadFileBufferProcessor = async (
  buffer: Buffer,
  pathname: string,
  options?: { extension?: string; mime?: string }
): Promise<string> => {
  const normalizedPath = pathname.replace(/^\/+/, "");
  // Determine extension if missing
  let finalExt = options?.extension;
  if (!finalExt) {
    const detected = await fileTypeFromBuffer(buffer).catch(() => undefined);
    finalExt = detected?.ext;
  }
  const needsExt = path.extname(normalizedPath) === "" && finalExt;
  const pathWithExt = needsExt ? `${normalizedPath}.${finalExt}` : normalizedPath;

  console.log("pathWithExt", pathWithExt);

  const api = bunnyApi();

  console.log("api.defaults.baseURL", api.defaults.baseURL);
  const response = await api.put(pathWithExt, buffer, {
    headers: { "Content-Type": "application/octet-stream" },
    maxBodyLength: Infinity,
  });

  if (response.status === 201) {
    const pullBase = getBunnyPullBaseUrl();
    return `${pullBase}/${pathWithExt}`;
  }
  throw new Error(`Failed to upload. Status: ${response.status}`);
};
