import { bunnyApi } from "../../config/storage/bunnyConfig";
import logger from "@blueprint/shared/utils/logging/logger";

/**
 * Deletes a file from BunnyCDN storage.
 *
 * @param {string} fileName - The name of the file to be deleted.
 *
 * @throws Will throw an error if the fileName is not provided.
 * @throws Will log and rethrow an error if the deletion fails for any reason.
 *
 * Logs a success message if the file is successfully deleted.
 * Logs an error message if the file cannot be deleted.
 */

export const deleteFileProcessor = async (fileName: string) => {
  try {
    if (!fileName) {
      throw new Error("File name is required");
    }
    const response = await bunnyApi.delete(
      fileName?.replace(process.env.BUNNY_PULL_ZONE_URL || "", "")
    );
    if (response.status === 200) {
      logger.info(`Deleted file: ${fileName}`);
    } else {
      logger.error("Failed to delete file");
    }
  } catch (error) {
    logger.error(`Failed to delete file ${fileName}: ${error}`);
    throw error;
  }
};
