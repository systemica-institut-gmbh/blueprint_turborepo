import type { QRCodeToDataURLOptions } from "qrcode";

export interface GenerateQrCodeOptions
  extends Omit<QRCodeToDataURLOptions, "color"> {
  backgroundColor?: string;
  dotColor?: string;
}
