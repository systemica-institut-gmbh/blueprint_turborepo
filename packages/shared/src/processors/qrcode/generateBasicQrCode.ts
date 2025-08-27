import * as QRCode from "qrcode";
import type { QRCodeToDataURLOptions } from "qrcode";
import { stableStringify } from "../../utils/json/stableStringify";

const defaultOptions: QRCodeToDataURLOptions = {
  color: {
    dark: "#000000", // dot color
    light: "#ffffff00", // background color
  },
  margin: 4,
  errorCorrectionLevel: "M",
  width: 300,
};

const qrCache = new Map<string, string>();

const makeCacheKey = (text: string, options: QRCodeToDataURLOptions): string =>
  `${text}::${stableStringify(options)}`;

/**
 * Generates a basic QR code for arbitrary text input.
 *
 * This processor generates a QR code for any given text input using the `qrcode` library.
 * The generated QR code is returned as a data URL that can be embedded in web applications.
 * The generated QR code is cached to avoid regenerating identical codes.
 *
 * @param {string} text - The text to encode in the QR code
 * @param {QRCodeToDataURLOptions} [options=defaultOptions] - QR code customization options:
 *   - color: Custom dark/light colors
 *   - margin: White space around code
 *   - errorCorrectionLevel: Error correction strength
 *   - width: Size in pixels
 * @returns {Promise<string>} A data URL containing the PNG QR code image
 * @throws {Error} If text is empty or not a string
 */
export const generateBasicQrCodeProcessor = async (
  text: string,
  options: QRCodeToDataURLOptions = defaultOptions
): Promise<string> => {
  try {
    if (!text.trim()) {
      throw new Error("Text must be a non-empty string for Normal QR Code");
    }

    // Check if the text is already in the cache and return it if found
    const cacheKey = makeCacheKey(text, options);
    if (qrCache.has(cacheKey)) {
      return qrCache.get(cacheKey) as string;
    }

    // Generate the QR Code as a data URL
    const qr = await QRCode.toDataURL(text, options);

    // Add the text and QR Code to the cache
    qrCache.set(cacheKey, qr);

    return qr;
  } catch (error) {
    throw error;
  }
};
