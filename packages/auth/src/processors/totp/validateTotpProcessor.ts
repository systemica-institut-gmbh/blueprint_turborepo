import { type Encoding, totp, type TotpVerifyOptions } from "speakeasy";
import { defaultTotpConfig } from "../../configs/totp/totpConfig";

export const validateTotp = (params: TotpVerifyOptions): boolean => {
  const {
    secret,
    token,
    encoding = defaultTotpConfig.encoding,
    window = defaultTotpConfig.window,
  } = params;

  if (!secret || !token) {
    throw new Error("Secret and token are required for TOTP validation");
  }

  return totp.verify({
    secret,
    encoding: encoding as Encoding,
    token,
    window,
  });
};
