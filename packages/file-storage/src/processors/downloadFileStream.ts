import { Readable } from "stream";
import { bunnyApi } from "../configs";

/**
 * Downloads a file from BunnyCDN and returns a stream.
 *
 * @param {string} fileUrl - The URL of the file to download.
 * @returns {ReadableStream} - A stream of the file content.
 */
export const downloadFileStreamProcessor = async (
  fileUrl: string,
): Promise<Readable> => {
  const storagePath = fileUrl
    .replace(/^https?:\/\/[^/]+\/?/i, "")
    .replace(/^\/+/, "");
  const api = bunnyApi();
  const res = await api.get(storagePath, { responseType: "stream" });
  return res.data as Readable;
};
