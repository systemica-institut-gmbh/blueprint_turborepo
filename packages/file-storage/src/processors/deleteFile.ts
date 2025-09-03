import { bunnyApi, getBunnyStorageZone } from "../configs";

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
    const api = bunnyApi();
    const zone = getBunnyStorageZone();
    let apiPath = pathname.trim();
    // Strip protocol + host OR bare host (pull zone or otherwise)
    apiPath = apiPath.replace(/^(?:https?:\/\/)?[^/]+\//i, "");
    // Remove leading slashes
    apiPath = apiPath.replace(/^\/+/, "");
    // If path still contains zone prefix (from full storage URL), drop it
    if (zone && apiPath.toLowerCase().startsWith(`${zone.toLowerCase()}/`)) {
      apiPath = apiPath.slice(zone.length + 1);
    }
    const res = await api.delete(apiPath);
    if (res.status !== 200) {
      throw new Error(`Failed to delete file. Status: ${res.status}`);
    }
  } catch (error) {
    throw error;
  }
};
