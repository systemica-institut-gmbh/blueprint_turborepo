import * as QRCode from "qrcode";
import type { QRCodeToDataURLOptions } from "qrcode";
import type { IGenerateQrCode } from "../../interfaces/qrcode";

const defaultOptions: QRCodeToDataURLOptions = {
  color: {
    dark: "#363F4A",
    light: "#ffffff", // Background color
  },
  width: 300,
};

const qrCache = new Map<string, string>();

/**
 * Generates an EPC QR code for payment information as per the EPC standard.
 *
 * This sub-processor generates a QR code for payment information following the EPC (European Payments Council) standards.
 * It uses the `qrcode` library to generate a data URL that can be embedded in web applications.
 *
 * @param {IGenerateQrCode} params - The payment details for the QR code (e.g., amount, creditor information).
 * @param {QRCodeToDataURLOptions} [options=defaultOptions] - The options for customizing the QR code (optional).
 * @returns {Promise<string>} - A promise that resolves to the QR code as a data URL.
 * @throws {Error} - Throws an error if required environment variables or invalid parameters (like amount <= 0) are missing.
 */
export const generateEpcQrCodeProcessor = async (
  params: IGenerateQrCode,
  options: QRCodeToDataURLOptions = defaultOptions
): Promise<string> => {
  // Check for required environment variables only if CreditorName or IBAN is not provided
  if (
    (!params.CreditorName || !params.IBAN) &&
    (!process.env.DEFAULT_CREDITOR_NAME || !process.env.DEFAULT_IBAN)
  ) {
    throw new Error(
      "Missing required environment variables: DEFAULT_CREDITOR_NAME or DEFAULT_IBAN"
    );
  }

  const DEFAULT_CREDITOR_NAME = process.env.DEFAULT_CREDITOR_NAME as string;
  const DEFAULT_IBAN = process.env.DEFAULT_IBAN as string;
  const {
    paymentAmount,
    invoiceNumber,
    BIC = "",
    CreditorName = DEFAULT_CREDITOR_NAME,
    IBAN = DEFAULT_IBAN,
  } = params;

  const amount = parseFloat(`${paymentAmount}`);
  if (amount <= 0) {
    throw new Error("Payment amount must be greater than 0");
  }

  // Construct the QR code data as per the EPC standard
  const qrData = [
    "BCD", // Explicitly define Service Tag
    "001", // Version
    "1", // Coding
    "SCT", // Identification
    BIC || "", // Optional BIC
    CreditorName,
    IBAN.replace(/\s+/g, ""), // Sanitize IBAN
    `EUR${amount.toFixed(2)}`, // Payment Amount
    "", // Additional newline
    "", // Additional newline
    invoiceNumber,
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
};
