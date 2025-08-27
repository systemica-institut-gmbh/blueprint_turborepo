import * as QRCode from "qrcode";
import type { QRCodeToDataURLOptions } from "qrcode";
import {
  validateEpcQrCode,
  type ValidateEpcQrCodePayload,
} from "../../schemas/qrcode";
import { getUtf8ByteLength } from "../../utils/bytes/getUtf8ByteLength";

const defaultOptions: QRCodeToDataURLOptions = {
  color: {
    dark: "#000000", // dot color
    light: "#ffffff00", // background color
  },
  margin: 4,
  errorCorrectionLevel: "M",
  width: 300,
};

const EPC_VERSION = "002";
const MAX_PAYLOAD_SIZE = 331; // in byte

const qrCache = new Map<string, string>();

/**
 * Generates an EPC QR code for payment information as per the EPC standard.
 *
 * This processor generates a QR code for payment information following the EPC (European Payments Council) standards.
 * It uses the `qrcode` library to generate a data URL that can be embedded in web applications.
 * The generated QR code is cached to avoid regenerating identical codes.
 *
 * @param {ValidateEpcQrCodePayload} payload - The payment details including:
 *   - paymentAmount: Amount between 0.01 and 999,999,999.99 (will be rounded to 2 decimals)
 *   - reference: Payment reference (max 140 chars)
 *   - bic: Bank identifier code (8-11 chars)
 *   - creditorName: Name of recipient (max 70 chars)
 *   - iban: International bank account number (spaces removed)
 * @param {QRCodeToDataURLOptions} [options=defaultOptions] - QR code customization options:
 *   - color: Custom dark/light colors
 *   - margin: White space around code
 *   - errorCorrectionLevel: Error correction strength
 *   - width: Size in pixels
 * @returns {Promise<string>} A data URL containing the PNG QR code image
 * @throws {Error} If payload validation fails or total payload exceeds MAX_PAYLOAD_SIZE bytes
 */
export const generateEpcQrCodeProcessor = async (
  payload: ValidateEpcQrCodePayload,
  options: QRCodeToDataURLOptions = defaultOptions
): Promise<string> => {
  try {
    const parsedPayload = validateEpcQrCode.parse(payload);

    const payloadSize = getUtf8ByteLength(parsedPayload);
    if (payloadSize > MAX_PAYLOAD_SIZE) {
      throw new Error(
        `EPC QR payload exceeds ${MAX_PAYLOAD_SIZE} bytes (got ${payloadSize})`
      );
    }

    const { paymentAmount, reference, bic, creditorName, iban } = parsedPayload;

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
