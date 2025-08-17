import fs from "fs";
import path from "path";
import FormData from "form-data";
import axios, { AxiosResponse } from "axios";
import jwt from "jsonwebtoken";

import {
  DecodedToken,
  FileCategoryEnum,
  IFileAPIOptions,
} from "../../interfaces/file/fileInterface";

import logger from "@blueprint/shared/utils/logging/logger";
import { getMimeType } from "@blueprint/shared/utils/file/getMIMEType";

/**
 * Generates a new access token using the FILE API key
 * and saves it as an environment variable.
 * @throws {Error} If the FILE API key is missing
 * @throws {Error} If the Base URL is missing
 * @returns {string} The generated access token
 */
export const generateAccessTokenProcessor = async () => {
  try {
    const baseURL = process.env.FILEAPI_URL;
    const apiKey = process.env.FILEAPI_API_KEY;

    if (!apiKey) throw new Error("FILE API key is missing");

    if (!baseURL) throw new Error("Base URL is missing");

    const issueTokenResponse: AxiosResponse<{ token: string }> =
      await axios.post(
        `${baseURL}/core/issueToken`,
        {},
        {
          headers: {
            accept: "application/json",
            "X-API-Key": apiKey,
          },
        }
      );

    process.env.FILEAPI_TOKEN = issueTokenResponse.data.token;
    return issueTokenResponse.data.token;
  } catch (error) {
    logger.info(`Error is generating token`, error);
  }
};

/**
 * Checks if a given token has expired.
 * @param {string} token - The JSON Web Token to check.
 * @returns {boolean} True if the token has expired, false otherwise.
 */
const checkTokenExpiryDate = (token: string): boolean => {
  const decoded = jwt.decode(token) as DecodedToken | null;
  return decoded?.exp ? Date.now() >= decoded.exp * 1000 : true;
};

const defaultOptions: IFileAPIOptions = {
  fileCategory: FileCategoryEnum.UNSPECIFIED,
  scopeSanitization: true,
  scopeValidation: true,
  scopeRenaming: false,
  allowedFileTypes: "",
  scopeImagePreprocessing: false,
  maxFileSize: 5,
  returnFile: true,
  scopeNamedEntityRecognition: false,
  scopeOpticalCharacterRecognition: false,
  scopeFileSizeCheck: false,
  scopeMalwareScan: false,
  scopeOptimization: false,
};

/**
 * Process a file using the fileapi service. This will upload the file
 * and return the processed file.
 *
 * @param {string} pathName - The local path of the file to upload.
 * @param {string} fileName - The name of the file.
 * @param {IFileAPIOptions} options - Parameters to pre-process the file.
 * @returns {Promise<Stream>} - The processed file.
 */
export const fileApiProcessor = async (
  pathName: string,
  fileName: string,
  options: IFileAPIOptions = defaultOptions
) => {
  try {
    const baseURL = process.env.FILEAPI_URL;
    let fileApiToken = process.env.FILEAPI_TOKEN;
    const extension = path.extname(fileName);
    const mimeType = getMimeType(extension);

    if (!baseURL) {
      logger.error("Base URL is missing");
      return;
    }

    if (!fileApiToken) {
      fileApiToken = await generateAccessTokenProcessor();
    } else {
      const isTokenExpired = checkTokenExpiryDate(fileApiToken!);
      if (isTokenExpired) {
        fileApiToken = await generateAccessTokenProcessor();
      }
    }

    const formData = new FormData();
    formData.append("file", fs.createReadStream(pathName), {
      filename: fileName,
      contentType: mimeType, // Update if necessary
    });

    // Add all parameters from options, using default if not provided
    formData.append(
      "file_category",
      options.fileCategory ?? defaultOptions.fileCategory
    );
    formData.append(
      "scope_sanitization",
      String(options.scopeSanitization ?? defaultOptions.scopeSanitization)
    );
    formData.append(
      "scope_validation",
      String(options.scopeValidation ?? defaultOptions.scopeValidation)
    );
    formData.append(
      "scope_renaming",
      String(options.scopeRenaming ?? defaultOptions.scopeRenaming)
    );
    formData.append(
      "allowed_filetypes",
      options.allowedFileTypes ?? defaultOptions.allowedFileTypes
    );
    formData.append(
      "scope_image_preprocessing",
      String(
        options.scopeImagePreprocessing ??
          defaultOptions.scopeImagePreprocessing
      )
    );
    formData.append(
      "max_file_size",
      String(options.maxFileSize ?? defaultOptions.maxFileSize)
    );
    formData.append(
      "return_file",
      String(options.returnFile ?? defaultOptions.returnFile)
    );
    formData.append(
      "scope_named_entity_recognition",
      String(
        options.scopeNamedEntityRecognition ??
          defaultOptions.scopeNamedEntityRecognition
      )
    );
    formData.append(
      "scope_optical_character_recognition",
      String(
        options.scopeOpticalCharacterRecognition ??
          defaultOptions.scopeOpticalCharacterRecognition
      )
    );
    formData.append(
      "scope_filesize_check",
      String(options.scopeFileSizeCheck ?? defaultOptions.scopeFileSizeCheck)
    );
    formData.append(
      "scope_malware_scan",
      String(options.scopeMalwareScan ?? defaultOptions.scopeMalwareScan)
    );
    formData.append(
      "scope_optimization",
      String(options.scopeOptimization ?? defaultOptions.scopeOptimization)
    );

    // Set up the headers
    const headers = {
      accept: "application/json",
      Authorization: `Bearer ${fileApiToken}`,
      ...formData.getHeaders(), // Include headers from FormData
    };

    const response = await axios.put(
      `${baseURL}/file_service/processFile`,
      formData,
      { headers, responseType: "stream" }
    );
    logger.info("Done!");
    return response.data;
  } catch (error: any) {
    logger.error(error.response?.data || error.message);
  }
};
