import { bunnyApi } from "@blueprint/shared/config/storage/bunnyConfig";
import fs from "fs";
import path from "path";
import process from "process";
import logger from "@blueprint/shared/utils/logging/logger";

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
  targetDir?: string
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
      logger.info(`Created directory: ${downloadedDirectory}`);
    }

    const response = await bunnyApi.get(fileName, {
      responseType: "stream",
      timeout: 30000,
    });

    if (response.status !== 200) {
      throw new Error(`Failed to download file. Status: ${response.status}`);
    }

    const writer = fs.createWriteStream(filePath);
    response.data.pipe(writer);

    return new Promise<string>((resolve, reject) => {
      writer.on("finish", () => {
        logger.info(`File successfully downloaded to: ${filePath}`);
        resolve(filePath);
      });

      writer.on("error", (error) => {
        fs.unlink(filePath, () => {}); // Delete corrupted file
        reject(new Error(`Failed to write file: ${error.message}`));
      });
    });
  } catch (error) {
    logger.error(`Download failed: ${error}`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    throw error;
  }
};
