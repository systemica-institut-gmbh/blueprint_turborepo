import { toDataURL } from "qrcode";
import { epcQrCodeSchema, type EpcQrCodePayload } from "../schemas/epc";
import type { GenerateQRCodeOptions } from "../configs/qrCode";
import {
  qrCodeDefaults,
  EPC_VERSION,
  MAX_EPC_PAYLOAD_BYTES,
} from "../configs/qrCode";
import { utf8Size } from "../utils/getUtf8ByteLength";
import { resolveCssVariables } from "../utils/resolveCssVariables";

export const generateEpcQrCodeProcessor = async (
  payload: EpcQrCodePayload,
  options: Partial<GenerateQRCodeOptions> = {},
): Promise<string> => {
  try {
    const { paymentAmount, reference, bic, creditorName, iban } =
      epcQrCodeSchema.parse(payload);

    const qrData = [
      "BCD",
      EPC_VERSION,
      "1",
      "SCT",
      bic,
      creditorName,
      iban,
      `EUR${paymentAmount.toFixed(2)}`,
      "",
      "",
      reference,
    ].join("\n");

    const size = utf8Size(qrData);
    if (size > MAX_EPC_PAYLOAD_BYTES) {
      throw new Error(
        `EPC QR code payload exceeds ${MAX_EPC_PAYLOAD_BYTES} bytes (got ${size})`,
      );
    }

    const merged: GenerateQRCodeOptions = {
      ...qrCodeDefaults,
      ...options,
      backgroundColor: resolveCssVariables(
        options.backgroundColor ?? qrCodeDefaults.backgroundColor,
      ),
      dotColor: resolveCssVariables(
        options.dotColor ?? qrCodeDefaults.dotColor,
      ),
    };

    const { backgroundColor, dotColor, ...rest } = merged;

    return await toDataURL(qrData, {
      ...rest,
      color: { dark: dotColor, light: backgroundColor },
    });
  } catch (error) {
    throw new Error("EPC QR code generation failed", { cause: error as Error });
  }
};
