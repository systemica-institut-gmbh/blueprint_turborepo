import type { GenerateQrCodeOptions } from "../interfaces/options";

export const defaultQrCodeOptions: Partial<GenerateQrCodeOptions> = {
  margin: 4,
  errorCorrectionLevel: "M",
  width: 300,
  backgroundColor: "#ffffff00",
  dotColor: "#000000",
};
