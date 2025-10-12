# Mongoose Plugin Guide

Transparent field encryption for Mongoose with blind indexes for equality
queries.

## Usage

```ts
import mongoose, { Schema } from "mongoose";
import { applyEncryption } from "@rrfo/encryption";

const userSchema = new Schema({
  firstName: String, // encrypted (default)
  lastName: { type: String, personal: true } as any,
  email: { type: String, lookup: true } as any, // encrypted + blind index
  phone: { type: String, lookup: true } as any, // encrypted + blind index
  bio: { type: String, secret: false }, // not encrypted
  role: { type: Schema.Types.ObjectId, ref: "Role", required: true }, // never encrypted
});

applyEncryption(userSchema);
const User = mongoose.model("User", userSchema);
```

## Behavior

- Encrypts fields on save; stores ciphertext in the field and envelope metadata
  in `_encryption`
- Post hooks (init/find/findOne/findOneAndUpdate) decrypt fields to plaintext on
  loaded documents
- Lookup fields get a deterministic blind index (HMAC over normalized value
  using a derived key)
- Equality queries (`$eq`, `$in`) on lookup fields are transformed to operate on
  the blind index
- Hash fields (`hash: true`) use Argon2id with a rotating pepper; no blind index
  support

## Hooks

- Pre-save: transforms problematic setters (lowercase/uppercase) to avoid
  corrupting ciphertext
- Pre query middleware: rewrites queries/updates for encrypted/lookup fields
- Post-init/find/...: decrypts fields on loaded docs, clears `_encryption` on
  the model instance

## Limitations

- Never encrypt `ObjectId` fields (breaks relations/indexes)
- Regex queries on encrypted fields are not supported
- Lookup supports equality semantics only

## Direct DB mutations

- If ciphertext or metadata in the database is tampered/changed directly,
  decrypt may fail and the plugin leaves values as-is on the model

## Re-encrypting with current KEKs

```ts
// On a document instance with plugin:
await doc.reencrypt();
```

## Configuration

- Dev/test: `USE_ENV_KEYS=true` with base64 keys
- Production: 1Password (Connect or Service Account)
