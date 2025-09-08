## Basic Usage Guide

This guide shows how to get started quickly with `@rrfo/encryption` for:

- Core encryption (seal/unseal)
- File encryption
- Mongoose integration with transparent field encryption and searchable fields

### Install

```bash
npm install @rrfo/encryption
```

### Environment Setup

For local development, you can use environment variables for keys and pepper:

```env
# Development mode: use env keys instead of 1Password
USE_ENV_KEYS=true
KEK1_ENV=base64-encoded-32-byte-key
KEK1_VERSION_ENV=v1
KEK2_ENV=base64-encoded-32-byte-key
KEK2_VERSION_ENV=v1

# Optional: Argon2id pepper from env (if not using 1Password)
USE_ENV_PEPPER=true
PEPPER_ENV=base64-encoded-pepper
PEPPER_VERSION_ENV=v1

# Logging
LOG_LEVEL=info
```

In production, configure 1Password Connect Server or a Service Account (see README for details). The library uses the official 1Password SDKs.

### Core Encryption (Strings, Buffers, Objects)

```typescript
import { seal, unseal, sealBuffer, unsealBuffer } from "@rrfo/encryption";

// Encrypt and decrypt a string
const envelope = await seal("Hello, world!");
const plaintext = await unseal(envelope); // Buffer | string

// Encrypt and decrypt a Buffer
const input = Buffer.from("Binary data");
const sealed = await sealBuffer(input);
const output = await unsealBuffer(sealed); // Buffer

// Encrypt and decrypt an object
const user = { name: "Alice", email: "alice@example.com" };
const userEnvelope = await seal(user);
const decryptedUser = JSON.parse((await unseal(userEnvelope)).toString());
```

#### Error handling

```typescript
import { EncryptionError, KeyManagementError } from "@rrfo/encryption";

try {
  const envelope = await seal("secret");
  const data = await unseal(envelope);
} catch (err) {
  if (err instanceof EncryptionError) {
    console.error("Encryption failed:", err.code);
  } else if (err instanceof KeyManagementError) {
    console.error("Key management failed:", err.code);
  } else {
    console.error(err);
  }
}
```

### File Encryption

```typescript
import { sealFile, unsealFile } from "@rrfo/encryption";

await sealFile("report.pdf", "report.pdf.enc");
await unsealFile("report.pdf.enc", "report-decrypted.pdf");
```

- Small files are processed in-memory.
- Large files are automatically chunked and stored as a JSON container.

### Mongoose Integration (Transparent Encryption)

```typescript
import mongoose from "mongoose";
import { applyEncryption } from "@rrfo/encryption";

const userSchema = new mongoose.Schema({
  firstName: String, // Encrypted by default
  lastName: { type: String, personal: true } as any,
  email: { type: String, lookup: true } as any, // Encrypted + searchable
  phone: { type: String, lookup: true } as any, // Encrypted + searchable
  bio: { type: String, encrypt: false }, // Not encrypted
});

// Plug-in transparent encryption
userSchema.plugin(applyEncryption);

const User = mongoose.model("User", userSchema);

await mongoose.connect("mongodb://localhost:27017/encryption-demo");

// Create - encrypted automatically
await User.create({
  firstName: "Alice",
  lastName: "Johnson",
  email: "alice@example.com",
  phone: "+1-555-0101",
  bio: "Public profile",
});

// Search on encrypted fields works transparently (via blind index)
const user = await User.findOne({ email: "alice@example.com" });
console.log(user?.email, user?.phone); // Decrypted values
```

Notes:

- String and Buffer fields are encrypted by default unless you set `encrypt: false` (or `secret: false`).
- Fields with `lookup: true` get a blind index for equality searches and `$in`. Regex searches on encrypted fields are not supported.
- In tests/dev you can set `USE_ENV_KEYS=true` to avoid requiring 1Password credentials.

### Troubleshooting

- Ensure `USE_ENV_KEYS=true` and valid base64 keys for local development.
- For 1Password usage, set `OP_SERVICE_ACCOUNT_TOKEN` or `OP_CONNECT_HOST` and `OP_CONNECT_TOKEN`, plus `OP_VAULT`.
- Set `LOG_LEVEL=debug` to get detailed logs.

### Next Steps

- See `README.md` for configuration details and the full API.
- See `docs/KEY_REWRAPPING.md` for rotating KEKs via re-wrapping.
