import * as QRCode from "qrcode";
import type { GenerateQrCodeOptions } from "../../interfaces/qrcode";

const defaultOptions: Partial<GenerateQrCodeOptions> = {
  margin: 4,
  errorCorrectionLevel: "M",
  width: 300,
  backgroundColor: "#ffffff00",
};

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
  options: GenerateQrCodeOptions
): Promise<string> => {
  try {
    if (!text.trim()) {
      throw new Error("Text must be a non-empty string for Normal QR Code");
    }

    // Merge default options with provided options
    const { backgroundColor, dotColor, ...rest } = {
      ...defaultOptions,
      ...options,
    };

    // Generate the QR Code as a data URL
    const qr = await QRCode.toDataURL(text, {
      ...rest,
      color: {
        dark: dotColor,
        light: backgroundColor,
      },
    });

    return qr;
  } catch (error) {
    throw error;
  }
};
