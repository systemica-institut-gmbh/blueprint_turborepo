import * as QRCode from "qrcode";
import type { QRCodeToDataURLOptions } from "qrcode";

const defaultOptions: QRCodeToDataURLOptions = {
  color: {
    dark: "#000000", // Black foreground
    light: "#ffffff00", // Transparent background
  },
  margin: 4,
  errorCorrectionLevel: "M",
  width: 300,
};

const qrCache = new Map<string, string>();

const stableStringify = (value: unknown): string => {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(
    ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)
  );
  return `{${entries
    .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`)
    .join(",")}}`;
};

const makeCacheKey = (text: string, options: QRCodeToDataURLOptions): string =>
  `${text}::${stableStringify(options)}`;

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
