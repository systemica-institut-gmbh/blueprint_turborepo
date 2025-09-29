// Use require to avoid naming conflicts with local package
import { toDataURL } from "qrcode";
import {
  validateEpcQrCode,
  type ValidateEpcQrCodePayload,
} from "../schemas/epc";
import { getUtf8ByteLength } from "../utils/getUtf8ByteLength";
import type { GenerateQrCodeOptions } from "../interfaces/options";
import { defaultQrCodeOptions } from "../constants/defaultOptions";

const EPC_VERSION = "002";
const MAX_PAYLOAD_SIZE = 331; // in byte

/**
 * Generates an EPC QR code for payment information as per the EPC standard.
 *
 * This processor generates a QR code for payment information following the EPC (European Payments Council) standards.
 * It uses the `qrcode` library to generate a data URL that can be embedded in web applications.
 *
 * @param {ValidateEpcQrCodePayload} payload - The payment details including:
 *   - paymentAmount: Amount between 0.01 and 999,999,999.99 (will be rounded to 2 decimals)
 *   - reference: Payment reference (max 140 chars)
 *   - bic: Bank identifier code (8-11 chars)
 *   - creditorName: Name of recipient (max 70 chars)
 *   - iban: International bank account number (spaces removed)
 * @param {GenerateQrCodeOptions} [options=defaultOptions] - QR code customization options
 * @returns {Promise<string>} A data URL containing the PNG QR code image
 * @throws {Error} If payload validation fails or total payload exceeds MAX_PAYLOAD_SIZE bytes
 */
export const generateEpcQrCodeProcessor = async (
  payload: ValidateEpcQrCodePayload,
  options: Partial<GenerateQrCodeOptions> = {},
): Promise<string> => {
  try {
    const parsedPayload = validateEpcQrCode.parse(payload);

    const payloadSize = getUtf8ByteLength(parsedPayload);
    if (payloadSize > MAX_PAYLOAD_SIZE) {
      throw new Error(
        `EPC QR payload exceeds ${MAX_PAYLOAD_SIZE} bytes (got ${payloadSize})`,
      );
    }

    const { paymentAmount, reference, bic, creditorName, iban } = parsedPayload;

    // Construct the QR code data as per the EPC standard
    const qrData = [
      "BCD", // Explicitly define Service Tag
      EPC_VERSION, // Version
      "1", // Coding
      "SCT", // Identification
      bic,
      creditorName,
      iban,
      `EUR${paymentAmount.toFixed(2)}`,
      "",
      "",
      reference,
    ].join("\n");

    const newPayloadSize = getUtf8ByteLength(qrData);
    if (newPayloadSize > MAX_PAYLOAD_SIZE) {
      throw new Error(
        `EPC QR payload exceeds ${MAX_PAYLOAD_SIZE} bytes (got ${newPayloadSize})`,
      );
    }

    // Merge default options with provided options
    const { backgroundColor, dotColor, ...rest } = {
      ...defaultQrCodeOptions,
      ...options,
    };

    // Generate the QR Code as a data URL
    const qr = await toDataURL(qrData, {
      ...rest,
      color: {
        dark: dotColor,
        light: backgroundColor,
      },
    });

    return qr;
  } catch (error) {
    throw new Error("EPC QR generation failed", { cause: error as Error });
  }
};
