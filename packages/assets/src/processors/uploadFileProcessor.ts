import fs from "fs";
import { bunnyApi } from "../config/bunnyConfig";

/**
 * Uploads a file to BunnyCDN.
 *
 * @param {string} filePath - The local path of the file to upload.
 * @param {string} fileName - The name of the file.
 *
 * @returns {Promise<string>} - The URL of the uploaded file.
 * @throws {Error} - If the file upload fails.
 */
export const uploadFileProcessor = async (
  filePath: string,
  fileName: string
): Promise<string | undefined> => {
  if (!fs.existsSync(filePath)) {
    console.error(`File does not exist: ${filePath}`);
  }

  const fileStream = fs.createReadStream(filePath);

  try {
    const uploadedFileResponse = await bunnyApi.put(fileName, fileStream, {
      headers: {
        "Content-Type": "application/octet-stream",
      },
    });

    if (
      uploadedFileResponse.data.HttpCode === 201 &&
      uploadedFileResponse.data.Message === "File uploaded."
    ) {
      return process.env.BUNNY_PULL_ZONE_URL + fileName;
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
 * @param {string} fileName - The name of the file.
 *
 * @returns {Promise<string>} - The URL of the uploaded file.
 */
export const uploadFileBufferProcessor = async (
  buffer: Buffer,
  fileName: string
) => {
  if (!buffer) {
    throw new Error("Buffer is required");
  }

  if (!fileName) {
    throw new Error("File name is required");
  }

  try {
    const uploadedFileResponse = await bunnyApi.put(fileName, buffer, {
      headers: {
        "Content-Type": "application/octet-stream",
      },
    });

    if (
      uploadedFileResponse.data.HttpCode === 201 &&
      uploadedFileResponse.data.Message === "File uploaded."
    ) {
      return process.env.BUNNY_PULL_ZONE_URL + fileName;
    } else {
      throw new Error(
        "Failed to upload. Status: " + uploadedFileResponse.status
      );
    }
  } catch (error) {
    console.error(`Error uploading file: ${error}`);
  }
};
