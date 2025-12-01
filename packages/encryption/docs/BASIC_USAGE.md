## Basic Usage Guide

Quick start with `@rrfo/encryption`:

- Core encryption (seal/unseal)
- File encryption
- Mongoose plugin (transparent field encryption + equality search)

### Install

```bash
bun add @rrfo/encryption
```

### Environment setup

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

LOG_LEVEL=info
```

### Core encryption (strings, buffers, objects)

```ts
import { seal, unseal, sealBuffer, unsealBuffer } from "@rrfo/encryption";

// String
const envelope = await seal("Hello, world!");
const plaintext = await unseal(envelope);

// Buffer (helpers)
const input = Buffer.from("Binary data");
const sealed = await sealBuffer(input);
const output = await unsealBuffer(sealed);

// Object
const user = { name: "Alice", email: "alice@example.com" };
const userEnvelope = await seal(user);
const decryptedUser = JSON.parse((await unseal(userEnvelope)).toString());
```

#### Error handling

```ts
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

### File encryption

```ts
import { sealFile, unsealFile } from "@rrfo/encryption";

await sealFile("report.pdf", "report.pdf.enc");
await unsealFile("report.pdf.enc", "report-decrypted.pdf");
```

- Small files are processed in-memory
- Large files automatically chunked into a JSON container

### Mongoose integration (transparent encryption)

```ts
import mongoose from "mongoose";
import { applyEncryption } from "@rrfo/encryption";

const userSchema = new mongoose.Schema({
  firstName: String, // encrypted by default
  lastName: { type: String, personal: true } as any,
  email: { type: String, lookup: true } as any, // encrypted + searchable
  phone: { type: String, lookup: true } as any, // encrypted + searchable
  bio: { type: String, secret: false }, // not encrypted
});

userSchema.plugin(applyEncryption);
const User = mongoose.model("User", userSchema);

await mongoose.connect("mongodb://localhost:27017/encryption-demo");

await User.create({
  firstName: "Alice",
  lastName: "Johnson",
  email: "alice@example.com",
  phone: "+1-555-0101",
  bio: "Public profile",
});

// Equality search via blind index
const user = await User.findOne({ email: "alice@example.com" });
console.log(user?.email, user?.phone);
```

Notes:

- String and Buffer fields are encrypted by default unless `secret: false`
- `lookup: true` enables equality search (`$eq`, `$in`)
- Regex on encrypted fields is not supported
- In dev/tests set `USE_ENV_KEYS=true` to avoid 1Password

### Troubleshooting

- Ensure valid base64 KEKs with `USE_ENV_KEYS=true`
- For 1Password, set `OP_SERVICE_ACCOUNT_TOKEN` or
  `OP_CONNECT_HOST`/`OP_CONNECT_TOKEN` and `OP_VAULT`
- Set `LOG_LEVEL=debug` for verbose logs

### See also

- docs/KEY_REWRAPPING.md for rotating KEKs via re-wrapping
- docs/SECURITY.md for security design
- docs/MONGOOSE.md for plugin details
