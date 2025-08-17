import fs from "fs";

import { EncryptionOriginalTypesEnum } from "@blueprint/shared/interfaces/encryption/encryptionInterface";

import { encryptData } from "@blueprint/shared/utils/encryption/encryptData";

/**
 * Encrypts a file and saves the encrypted content to a new file.
 *
 * This function reads the contents of the specified file, converts the
 * data to Base64 format, encrypts it, and then saves the encrypted
 * data to a new file with an `.enc` extension.
 *
 * @param {string} filePath - The local path of the file to encrypt.
 * This should include the full file name, including its extension.
 *
 * @returns {Promise<void>} - A promise that resolves when the encryption
 */
export const encryptFileProcessor = async (filePath: string): Promise<void> => {
  const data = fs.readFileSync(filePath);
  const base64Data = data.toString("base64");
  const encryptedData = await encryptData(
    base64Data,
    EncryptionOriginalTypesEnum.STRING,
    "fileName"
  );
  fs.writeFileSync(`${filePath}.enc`, encryptedData);
};
