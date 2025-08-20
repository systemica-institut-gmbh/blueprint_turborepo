import * as QRCode from "qrcode";
import type { QRCodeToDataURLOptions } from "qrcode";

const defaultOptions: QRCodeToDataURLOptions = {
  color: {
    dark: "#363F4A",
    light: "#ffffff", // Background color
  },
  width: 300,
};

const qrCache = new Map<string, string>();

/**
 * Generates a basic QR code for arbitrary text input.
 *
 * This sub-processor generates a QR code for any given text input. It uses the `qrcode` library to generate a data URL.
 * This can be used for general-purpose QR code generation.
 *
 * @param {string} text - The text to encode in the QR code.
 * @param {QRCodeToDataURLOptions} [options=defaultOptions] - The options for customizing the QR code (optional).
 * @returns {Promise<string>} - A promise that resolves to the QR code as a data URL.
 * @throws {Error} - Throws an error if the `text` is empty or not a string.
 */
export const generateBasicQrCodeProcessor = async (
  text: string,
  options: QRCodeToDataURLOptions = defaultOptions
): Promise<string> => {
  if (!text || typeof text !== "string") {
    throw new Error("Text must be a non-empty string for Normal QR Code");
  }

  // Check if the text is already in the cache and return it if found
  if (qrCache.has(text)) {
    return qrCache.get(text) as string;
  }

  // Generate the QR Code as a data URL
  const qr = await QRCode.toDataURL(text, options);

  // Add the text and QR Code to the cache
  qrCache.set(text, qr);

  return qr;
};
