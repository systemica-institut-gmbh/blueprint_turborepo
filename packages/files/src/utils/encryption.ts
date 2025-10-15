import { sealBuffer, unsealBuffer, type Envelope } from "@repo/encryption";

export type EncryptResult = {
  envelope: Envelope;
  ciphertext: Buffer;
};

export async function encryptBuffer(input: Buffer): Promise<EncryptResult> {
  const envelope = await sealBuffer(input);
  const ciphertext = Buffer.from(envelope.ciphertext, "base64");
  return { envelope, ciphertext };
}

export async function decryptBuffer(
  envelope: Envelope,
  ciphertext: Buffer,
): Promise<Buffer> {
  const merged: Envelope = {
    ...envelope,
    ciphertext: ciphertext.toString("base64"),
  };
  const out = await unsealBuffer(merged);
  return Buffer.isBuffer(out) ? out : Buffer.from(out);
}
