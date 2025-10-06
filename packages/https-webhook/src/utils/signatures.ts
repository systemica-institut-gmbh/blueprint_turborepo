import { fileApiWebhookPayloadSchema } from "../schemas/webhook";
import { createHmac, timingSafeEqual } from "crypto";

export interface VerifySignatureOptions {
  secret: string;
  payload: string;
  signature: string;
  timestamp: number;
}

export function signPayload(
  secret: string,
  payload: string,
  timestamp: number,
) {
  const hmac = createHmac("sha256", secret);
  hmac.update(`${timestamp}.${payload}`);
  return hmac.digest("base64");
}

export function verifySignature({
  secret,
  payload,
  signature,
  timestamp,
}: VerifySignatureOptions): boolean {
  const expected = signPayload(secret, payload, timestamp);
  const expectedBuf = Buffer.from(expected);
  const actualBuf = Buffer.from(signature);
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, actualBuf);
}

export function parsePayload(body: string) {
  return fileApiWebhookPayloadSchema.parse(JSON.parse(body));
}
