import { bunnyApi } from "@blueprint/shared/config/storage/bunnyConfig";
import { Readable } from "stream";

/**
 * Downloads a file from BunnyCDN and returns a stream.
 *
 * @param {string} fileUrl - The URL of the file to download.
 * @returns {ReadableStream} - A stream of the file content.
 */
export const downloadFileStreamProcessor = async (
  fileUrl: string
): Promise<Readable> => {
  const response = await bunnyApi.get(fileUrl, { responseType: "stream" });
  return response.data;
};
