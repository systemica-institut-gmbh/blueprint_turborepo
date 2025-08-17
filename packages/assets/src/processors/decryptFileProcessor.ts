import fs from "fs";
import { decryptData } from "../../utils/encryption/decryptData";

/**
 * Decrypts a previously encrypted file.
 *
 * This function reads the contents of an encrypted file, decrypts the data,
 * and writes the decrypted content to a new file. The original encrypted file
 * is deleted upon successful decryption.
 *
 * @param {string} encryptedFilePath - The local path of the encrypted file to decrypt.
 * This should include the full file name with the `.enc` extension.
 *
 */
export async function decryptFileProcessor(encryptedFilePath: string) {
  const encryptedData = fs.readFileSync(encryptedFilePath, "utf-8");
  const plainText = await decryptData(encryptedData, "fileName");
  if (plainText) {
    const decryptedData = Buffer.from(plainText, "base64"); // Decode from Base64
    fs.writeFileSync(`${encryptedFilePath.replace(".enc", "")}`, decryptedData);
    if (fs.existsSync(encryptedFilePath)) {
      fs.unlink(encryptedFilePath, () => {});
    }
  }
}
