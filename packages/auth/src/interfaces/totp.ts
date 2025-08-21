export interface ITotpSecret {
  ascii: string;
  base32: string;
  otpAuthUrl: string;
  label: string;
}

export interface ITotpConfig {
  length: number;
  name: string;
  issuer: string;
}

export interface ITotpValidation {
  secret: string;
  token: string;
  encoding: string;
  window: number;
}

export interface ITotpResponse {
  imageUrl: string;
  secret: string;
}
