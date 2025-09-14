/**
 * Utility function to generate a cipher based on user details.
 *
 * @param {string} firstName - The first name of the user.
 * @param {string} lastName - The last name of the user.
 * @param {string} dob - The date of birth of the user in ISO format.
 * @returns {string} The base cipher generated from the user details.
 */
export const generateCipher = (
  firstName: string,
  lastName: string,
  dob: string,
): string => {
  const firstNameLetters = firstName.trim().substring(0, 2).toUpperCase();
  const lastNameLetters = lastName.trim().substring(0, 2).toUpperCase();
  const birthDate = new Date(dob);

  const day = birthDate.getUTCDate().toString().padStart(2, "0");
  const month = (birthDate.getUTCMonth() + 1).toString().padStart(2, "0");
  const year = birthDate.getUTCFullYear().toString().substring(2);

  return `${firstNameLetters}${lastNameLetters}${day}${month}${year}`;
};

/**
 * Utility function to calculate the next available cipher character.
 *
 * @param {Array<string>} existingCiphers - List of existing ciphers matching the base cipher.
 * @returns {string} The next available character for the cipher.
 */
export const getNextCipherChar = (existingCiphers: Array<string>): string => {
  if (!existingCiphers || existingCiphers.length === 0) {
    return "A";
  }

  const characters = existingCiphers.map(
    (cipher) => cipher.match(/([A-Z])$/)?.[1] || "A",
  );

  const maxChar = characters.reduce(
    (max, char) => (char > max ? char : max),
    "A",
  );
  return String.fromCharCode(maxChar.charCodeAt(0) + 1);
};
