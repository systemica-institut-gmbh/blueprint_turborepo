import { seal, unseal } from "@repo/encryption";

export type EncryptResult = { envelope: any; ciphertext: Buffer };

export async function encryptBuffer(input: Buffer | string | object): Promise<EncryptResult> {
  const env = await seal(input as any);
  const ciphertext = Buffer.from(env.ciphertext, "base64");
  return { envelope: env, ciphertext };
}

export async function decryptBuffer(envelope: any, ciphertext: Buffer): Promise<Buffer> {
  const merged = { ...envelope, ciphertext: ciphertext.toString("base64") };
  const out = await unseal(merged);
  return Buffer.isBuffer(out) ? out : Buffer.from(out);
}
