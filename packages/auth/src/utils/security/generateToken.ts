/**
 * Generates a random alphanumeric token of the specified length.
 *
 * @param {number} length - The desired length of the token.
 * @returns {string} A randomly generated alphanumeric token.
 *
 * @example
 * // Generates a token of length 16
 * const token = generateToken(16);
 * console.log(token); // Output: 'aBc123DeFgHiJkLm'
 */
const generateToken = (length: number) => {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let token = "";
  for (let i = 0; i < length; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
};

export default generateToken;
