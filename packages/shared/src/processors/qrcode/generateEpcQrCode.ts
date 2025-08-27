import * as QRCode from "qrcode";
import type { QRCodeToDataURLOptions } from "qrcode";
import {
  validateEpcQrCode,
  type ValidateEpcQrCodeParams,
} from "../../schemas/qrcode";

const defaultOptions: QRCodeToDataURLOptions = {
  color: {
    dark: "#000000", // Black foreground
    light: "#ffffff00", // Transparent background
  },
  margin: 4,
  errorCorrectionLevel: "M",
  width: 300,
};

const EPC_VERSION = "002";

const qrCache = new Map<string, string>();

/**
 * Generates an EPC QR code for payment information as per the EPC standard.
 *
 * This sub-processor generates a QR code for payment information following the EPC (European Payments Council) standards.
 * It uses the `qrcode` library to generate a data URL that can be embedded in web applications.
 *
 * @param {ValidateEpcQrCodeParams} params - The payment details for the QR code (e.g., amount, creditor information).
 * @param {QRCodeToDataURLOptions} [options=defaultOptions] - The options for customizing the QR code (optional).
 * @returns {Promise<string>} - A promise that resolves to the QR code as a data URL.
 * @throws {Error} - Throws an error if required environment variables or invalid parameters (like amount <= 0) are missing.
 */
export const generateEpcQrCodeProcessor = async (
  params: ValidateEpcQrCodeParams,
  options: QRCodeToDataURLOptions = defaultOptions
): Promise<string> => {
  try {
    const { paymentAmount, reference, bic, creditorName, iban } =
      validateEpcQrCode.parse(params);

    // Construct the QR code data as per the EPC standard
    const qrData = [
      "BCD", // Explicitly define Service Tag
      EPC_VERSION, // Version
      "1", // Coding
      "SCT", // Identification
      bic, // Optional BIC
      creditorName,
      iban, // Sanitize IBAN
      `EUR${paymentAmount}`, // Payment Amount
      "", // Additional newline
      "", // Additional newline
      reference,
    ].join("\n");

    // Check if the QR code data is already in the cache and return it if found
    if (qrCache.has(qrData)) {
      return qrCache.get(qrData) as string;
    }

    // Generate the QR Code as a data URL
    const qr = await QRCode.toDataURL(qrData, options);

    // Add the QR code data and QR Code to the cache
    qrCache.set(qrData, qr);

    return qr;
  } catch (error) {
    throw error;
  }
};
