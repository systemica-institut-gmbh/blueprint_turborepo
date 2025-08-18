import speakeasy from "speakeasy";
import { toDataURL, type QRCodeToDataURLOptions } from "qrcode";

import {
  type ITotpConfig,
  type ITotpResponse,
} from "../../interfaces/totpInterface";

import { defaultTotpConfig } from "../../configs/totp/totpConfig";

export const generateTotp = async (
  email: string,
  config?: Partial<ITotpConfig>,
  qrCodeOptions?: QRCodeToDataURLOptions
): Promise<ITotpResponse> => {
  // Generate TOTP secret
  if (!email || typeof email !== "string") {
    throw new Error("Email must be a non-empty string");
  }

  const mergedConfig = {
    ...defaultTotpConfig,
    ...config,
    name: email,
  };
  console.log({
    length: mergedConfig.length,
    name: mergedConfig.name,
    issuer: mergedConfig.issuer,
  });

  const secret = speakeasy.generateSecret({
    length: mergedConfig.length,
    name: mergedConfig.name,
    issuer: mergedConfig.issuer,
  });

  const otpAuthUrl = speakeasy.otpauthURL({
    secret: secret.ascii,
    label: mergedConfig.name,
    issuer: mergedConfig.issuer,
  });

  if (!otpAuthUrl) {
    throw new Error("Invalid TOTP secret configuration");
  }
  const imageUrl = await toDataURL(otpAuthUrl, qrCodeOptions || {});

  return {
    secret: secret.base32,
    imageUrl,
  };
};
