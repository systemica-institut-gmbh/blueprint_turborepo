export type WrappedKey = {
  data: string;
  kekVersion: string;
  nonce: string;
  kid: string;
  alg: string;
  wrapVersion: string;
  context?: string;
};

export type Envelope = {
  ciphertext: string;
  algorithm: "XChaCha20-Poly1305";
  wrappedDEK1: WrappedKey;
  wrappedDEK2: WrappedKey;
  timestamp: string;
  metadata?: unknown;
};
