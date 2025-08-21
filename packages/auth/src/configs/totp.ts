export const defaultTotpConfig = {
  length: 10,
  issuer: process.env.NEXT_PUBLIC_APP_NAME,
  window: 1,
  encoding: "base32" as const,
};
