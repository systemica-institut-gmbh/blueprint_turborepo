import type { GenerateQrCodeOptions } from "../../interfaces/qrcode";

export const defaultQrCodeOptions: Partial<GenerateQrCodeOptions> = {
  margin: 4,
  errorCorrectionLevel: "M",
  width: 300,
  backgroundColor: "#ffffff00",
};
