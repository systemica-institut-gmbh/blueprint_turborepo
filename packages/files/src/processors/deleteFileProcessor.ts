import { bunnyApi } from "../config/bunny";

/**
 * Deletes a file from BunnyCDN storage.
 *
 * @param {string} pathname - The name of the file to be deleted.
 *
 * @throws Will throw an error if the pathname is not provided.
 * @throws Will log and rethrow an error if the deletion fails for any reason.
 *
 * Logs a success message if the file is successfully deleted.
 * Logs an error message if the file cannot be deleted.
 */

export const deleteFileProcessor = async (pathname: string) => {
  try {
    if (!pathname) {
      throw new Error("File name is required");
    }
    const response = await bunnyApi.delete(
      pathname?.replace(process.env.BUNNY_PULL_ZONE_URL || "", "")
    );
    if (response.status === 200) {
      console.info(`Deleted file: ${pathname}`);
    } else {
      console.error("Failed to delete file");
    }
  } catch (error) {
    console.error(`Failed to delete file ${pathname}: ${error}`);
    throw error;
  }
};
