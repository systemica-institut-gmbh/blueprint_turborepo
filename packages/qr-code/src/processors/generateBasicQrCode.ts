import { toDataURL } from "qrcode";
import type { GenerateQrCodeOptions } from "../interfaces/options";
import { defaultQrCodeOptions } from "../constants/defaultOptions";
import { getUtf8ByteLength } from "../utils/getUtf8ByteLength";

const MAX_TEXT_BYTES = 4096;

/**
 * Generates a basic QR code for arbitrary text input.
 *
 * This processor generates a QR code for any given text input using the `qrcode` library.
 * The generated QR code is returned as a data URL that can be embedded in web applications.
 *
 * @param {string} text - The text to encode in the QR code
 * @param {GenerateQrCodeOptions} [options=defaultOptions] - QR code customization options
 * @returns {Promise<string>} A data URL containing the PNG QR code image
 * @throws {Error} If text is empty or not a string
 */
export const generateBasicQrCodeProcessor = async (
  text: string,
  options: Partial<GenerateQrCodeOptions> = {},
): Promise<string> => {
  try {
    if (!text.trim()) {
      throw new Error("Text must be a non-empty string for Basic QR Code");
    }

    const textSize = getUtf8ByteLength(text);
    if (textSize > MAX_TEXT_BYTES) {
      throw new Error(
        `Text too large for QR code (max ${MAX_TEXT_BYTES} bytes, got ${textSize})`,
      );
    }

    // Merge default options with provided options
    const { backgroundColor, dotColor, ...rest } = {
      ...defaultQrCodeOptions,
      ...options,
    };

    // Generate the QR Code as a data URL
    const qr = await toDataURL(text, {
      ...rest,
      color: {
        dark: dotColor,
        light: backgroundColor,
      },
    });

    return qr;
  } catch (error) {
    throw new Error("Basic QR generation failed", { cause: error as Error });
  }
};
