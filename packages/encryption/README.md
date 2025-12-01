## @repo/encryption

A hardened envelope encryption library with:

- AEAD XChaCha20-Poly1305 for data and key wrapping
- Canonical TLV AAD binding with self-describing headers
- Per-purpose KEK subkeys via crypto_kdf_derive_from_key (domain separation)
- Strict unwrap verification of KEK id/version and header values
- In-process nonce reuse guard (bounded LRU)
- Memory hygiene (memzero on sensitive buffers)
- Uniform external error messages to avoid leakage
- Transparent Mongoose plugin with blind indexes for equality search
- Re-wrapping service to rotate KEKs without changing ciphertext

Built and tested with Bun.

### Install

```bash
bun add @repo/encryption
```

### Quick start

```ts
import { seal, unseal } from "@repo/encryption";

// Encrypt strings, Buffers, or objects
const envelope = await seal({ message: "hello" });
const plaintext = await unseal(envelope); // Buffer | string
```

### Environment configuration

Development/testing with environment KEKs:

```env
USE_ENV_KEYS=true
KEK1_ENV=base64-encoded-32-byte-key
KEK1_VERSION_ENV=v1
KEK2_ENV=base64-encoded-32-byte-key
KEK2_VERSION_ENV=v1

# Optional: Argon2id pepper
USE_ENV_PEPPER=true
PEPPER_ENV=base64-encoded-pepper
PEPPER_VERSION_ENV=v1
```

Production via 1Password (Connect or Service Account). See Security and Key
Management below.

## Features

- Envelope encryption (DEK for data, KEKs wrap DEK)
- AAD with canonical TLV encoding binds wrapped keys to headers:
  - kid, kver, alg, wrapVersion, context, schema version
- Strict unwrap checks: KEK id and version must match header before decrypt
- Per-purpose subkeys derived from KEKs
- 24-byte nonces via CSPRNG with bounded LRU to prevent accidental reuse
- Uniform external error: "Failed to decrypt data"
- `sodium.memzero` on derived keys and AAD buffers
- Mongoose plugin for transparent field encryption and equality search via blind
  indexes
- Rewrapping service to rotate KEKs without touching ciphertext

## API

All functions auto-initialize on first use.

### Core

```ts
import { seal, unseal, sealBuffer, unsealBuffer } from "@repo/encryption";

// Strings/objects
const envelope = await seal("Hello");
const out = await unseal(envelope); // string | Buffer

// Buffers (convenience helpers)
const envBuf = await sealBuffer(Buffer.from("data"));
const outBuf = await unsealBuffer(envBuf); // Buffer
```

Envelope shape:

```ts
type Envelope = {
  ciphertext: string;
  algorithm: "XChaCha20-Poly1305";
  wrappedDEK1: WrappedKey;
  wrappedDEK2: WrappedKey;
  timestamp: string;
};

type WrappedKey = {
  data: string;
  kekVersion: string;
  nonce: string;
  kid: string;
  alg: string;
  wrapVersion: string;
  context?: string;
};
```

### Files

```ts
import { sealFile, unsealFile } from "@repo/encryption";

await sealFile("report.pdf", "report.pdf.enc");
await unsealFile("report.pdf.enc", "report-decrypted.pdf");
```

Small files are processed in-memory; larger files are chunked automatically.

### Mongoose plugin

```ts
import mongoose, { Schema } from "mongoose";
import { applyEncryption } from "@repo/encryption";

const userSchema = new Schema({
  firstName: String, // encrypted by default
  email: { type: String, lookup: true } as any, // encrypted + searchable
  bio: { type: String, secret: false }, // not encrypted
});

applyEncryption(userSchema);
const User = mongoose.model("User", userSchema);

await User.create({
  firstName: "Alice",
  email: "alice@example.com",
  bio: "Public",
});
const found = await User.findOne({ email: "alice@example.com" }); // decrypted on model
```

Notes:

- ObjectId fields are never encrypted (to preserve relations/indexes)
- `lookup: true` enables equality queries via blind index
- `hash: true` uses Argon2id with pepper instead of encrypting (no lookup)
- See docs/MONGOOSE.md for hooks, caveats, and query transformations

### Rewrapping service

Rotate KEKs without changing ciphertext.

```ts
import { RewrappingService } from "@repo/encryption";

const service = new RewrappingService();
await service.initialize();

// Analyze
const impact = await service.getImpactAnalysis(User, "KEK1", "v1");

// Rewrap a document: KEK1 v1 -> v2
await service.rewrapDocument(doc, "KEK1", "v1", "v2", false);
```

See docs/KEY_REWRAPPING.md for end-to-end guidance and Kubernetes job notes.

## Key management

Two modes:

- Environment KEKs (`USE_ENV_KEYS=true`): simplest for dev/test
- 1Password (Connect or Service Account): production

On unwrap, KEK id/version must match the header in the wrapped key before AEAD
decryption.

## Security design

Read docs/SECURITY.md for details on:

- TLV AAD wire format and header fields
- KEK subkey derivation (`crypto_kdf_derive_from_key`)
- Nonce policy and LRU guard
- Uniform error surface
- Memory hygiene and AEAD API use

## Testing

```bash
bun test

# Filter
bun test --filter envelope
```

Includes property tests, tamper/AAD/header tests, large payloads, and Mongoose
integration using mongodb-memory-server. See docs/TESTING.md.

## Troubleshooting

- Ensure `USE_ENV_KEYS=true` with valid base64 keys for local runs
- Mongoose: avoid encrypting ObjectIds; use `lookup: true` for equality search
- Uniform decryption errors: inspect logs for internal codes

## License

Internal package for Systemica blueprint projects.
