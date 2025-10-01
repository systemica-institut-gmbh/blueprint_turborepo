import type { QRCodeToDataURLOptions } from 'qrcode';

export interface GenerateQRCodeOptions extends Omit<QRCodeToDataURLOptions, 'color'> {
  backgroundColor?: string;
  dotColor?: string;
}

export const CONFIG = {
  cssVariables: {
    '--color-white': '#FFFFFF',
    '--color-primary': '#ea4343',
    '--color-dark-gray': '#0E0E0E',
  },
  qrCodeDefaults: {
    margin: 4,
    errorCorrectionLevel: 'M',
    width: 300,
    backgroundColor: '#ffffff00',
    dotColor: '#000000',
  } as const satisfies Partial<GenerateQRCodeOptions>,
  epcQrCodeDefaults: {
    version: '002' as const,
    maxPayloadBytes: 331,
  },
  limits: {
    maxTextBytes: 2331,
  },
} as const;

export type QRCodeConfig = typeof CONFIG;

export const qrCodeDefaults = CONFIG.qrCodeDefaults;
export const EPC_VERSION = CONFIG.epcQrCodeDefaults.version;
export const MAX_EPC_PAYLOAD_BYTES = CONFIG.epcQrCodeDefaults.maxPayloadBytes;
export const MAX_TEXT_BYTES = CONFIG.limits.maxTextBytes;


