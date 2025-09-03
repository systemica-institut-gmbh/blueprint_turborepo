import fs from "fs";
import path from "path";
import process from "process";
import { bunnyApi } from "../configs";

/**
 * Downloads a file from a given URL and saves it locally.
 *
 * @param {string} fileUrl - The URL of the file to download.
 * @param {string} [targetDir] - The directory to save the file in. Defaults to
 *   `LOCAL_FILE_STORAGE_DIR` or `frontend/public/components`.
 * @returns {Promise<string>} - The local file path of the downloaded file.
 * @throws {Error} - If the file URL is missing or if there is an error downloading
 *   the file.
 */
export const downloadFileProcessor = async (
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
    // Ensure target directory exists
    if (!fs.existsSync(downloadedDirectory)) {
      fs.mkdirSync(downloadedDirectory, { recursive: true });
      // created target directory
    }

    const writer = fs.createWriteStream(filePath);
    const storagePath = fileUrl
      .replace(/^https?:\/\/[^/]+\/?/i, "")
      .replace(/^\/+/, "");
    const api = bunnyApi();
    const res = await api.get(storagePath, { responseType: "stream" });
    if (res.status !== 200) {
      throw new Error(`Failed to download file. Status: ${res.status}`);
    }
    res.data.pipe(writer);
    await new Promise<void>((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
    });

    return new Promise<string>((resolve, reject) => {
      writer.on("finish", () => {
        // file written successfully
        resolve(filePath);
      });

      writer.on("error", (error) => {
        fs.unlink(filePath, () => {}); // Delete corrupted file
        reject(new Error(`Failed to write file: ${error.message}`));
      });
    });
  } catch (error) {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    throw error;
  }
};
