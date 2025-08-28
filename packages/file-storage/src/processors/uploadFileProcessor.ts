import fs from "fs/promises";
import { bunnyApi } from "../config/bunny";

/**
 * Uploads a file to BunnyCDN.
 *
 * @param {string} filepath - The local path of the file to upload.
 * @param {string} pathname - The name of the file.
 *
 * @returns {Promise<string>} - The URL of the uploaded file.
 * @throws {Error} - If the file upload fails.
 */
export const uploadFileProcessor = async (
  filepath: string,
  pathname: string
): Promise<string | undefined> => {
  if (!(await fs.exists(filepath))) {
    console.error(`File does not exist: ${filepath}`);
  }

  const fileHandle = await fs.open(filepath, "r");
  const fileStream = fileHandle.createReadStream();

  try {
    const uploadedFileResponse = await bunnyApi.put(pathname, fileStream, {
      headers: {
        "Content-Type": "application/octet-stream",
      },
    });

    if (
      uploadedFileResponse.data.HttpCode === 201 &&
      uploadedFileResponse.data.Message === "File uploaded."
    ) {
      return process.env.BUNNY_PULL_ZONE_URL + pathname;
    } else {
      throw new Error(
        "Failed to upload. Status: " + uploadedFileResponse.status
      );
    }
  } catch (error) {
    console.error(`Error uploading file: ${error}`);
    throw error;
  }
};

/**
 * Uploads a file buffer to BunnyCDN.
 *
 * @param {Buffer} buffer - The file buffer to upload.
 * @param {string} pathname - The name of the file.
 *
 * @returns {Promise<string>} - The URL of the uploaded file.
 */
export const uploadFileBufferProcessor = async (
  buffer: Buffer,
  pathname: string
) => {
  try {
    const uploadedFileResponse = await bunnyApi.put(pathname, buffer, {
      headers: {
        "Content-Type": "application/octet-stream",
      },
    });

    if (
      uploadedFileResponse.data.HttpCode === 201 &&
      uploadedFileResponse.data.Message === "File uploaded."
    ) {
      return process.env.BUNNY_PULL_ZONE_URL + pathname;
    } else {
      throw new Error(
        "Failed to upload. Status: " + uploadedFileResponse.status
      );
    }
  } catch (error) {
    console.error(`Error uploading file: ${error}`);
    throw error;
  }
};
