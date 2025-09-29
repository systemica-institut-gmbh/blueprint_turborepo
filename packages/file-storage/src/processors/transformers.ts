import { seal, unseal } from "@repo/encryption";

export type EncryptResult = {
  envelope: Record<string, unknown>;
  ciphertext: Buffer;
};

export async function encryptBuffer(
  input: Buffer | string | object,
): Promise<EncryptResult> {
  const env = await seal(input as unknown);
  const ciphertext = Buffer.from(env.ciphertext, "base64");
  return { envelope: env, ciphertext };
}

export async function decryptBuffer(
  envelope: Record<string, unknown>,
  ciphertext: Buffer,
): Promise<Buffer> {
  const merged = {
    ...(envelope as Record<string, unknown>),
    ciphertext: ciphertext.toString("base64"),
  };
  const out = await unseal(merged as unknown);
  return Buffer.isBuffer(out) ? out : Buffer.from(out);
}
