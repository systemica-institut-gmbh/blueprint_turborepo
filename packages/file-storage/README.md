# @repo/file-storage

File storage and management package for the Blueprint Turborepo. It provides
first‑class BunnyCDN integration, optional at‑rest encryption, Mongo‑backed file
metadata, and convenient processors for uploading, downloading, and cleanup.

## Highlights

- **BunnyCDN integration** with configurable region and pull‑zone base URL
- **Two upload modes**: from local path or from Buffer
- **Optional encryption at rest** using `@repo/encryption` (envelope sealed and
  stored with file metadata)
- **Mongo‑backed metadata** via a `File` Mongoose model
- **Safe deletion** of single files and whole folder prefixes
- **Robust download** with optional auto‑decrypt
- **Bun‑first** runtime and testing

## Directory Structure

```
src/
├── configs/
│   ├── bunny.ts          # BunnyCDN axios client + helpers
│   └── index.ts
├── models/
│   └── index.ts          # Mongoose File model with encryption plugin
└── processors/
    ├── deleteFile.ts     # Delete a single object
    ├── bulkDelete.ts     # Recursively delete a prefix in Bunny storage
    ├── downloadFile.ts   # Download to local filesystem (with optional auto-decrypt)
    ├── uploadFileFromBuffer.ts
    ├── uploadFileFromPath.ts
    └── index.ts
└── utils/
    └── encryption.ts     # encryptBuffer/decryptBuffer helpers
```

## Environment Variables

The Bunny client requires the following variables:

```env
# Bunny Storage (required)
BUNNY_STORAGE_ZONE_NAME=your-storage-zone-name
BUNNY_STORAGE_ACCESS_TOKEN=your-bunnycdn-access-key
BUNNY_PULL_ZONE_URL=https://your-pull-zone.example.com

# Optional (defaults shown)
BUNNY_STORAGE_REGION=""                  # e.g. "ny", "la", "sg"; empty => DE
BUNNY_STORAGE_BASE_HOSTNAME=storage.bunnycdn.com

# Local download target default (used by downloadFile when target dir not provided)
LOCAL_FILE_STORAGE_DIR=/frontend/public/components
```

If any required env is missing, the package throws with a descriptive error.

## API Reference

### Configs

- `bunnyApi()` → Axios instance configured for Bunny Storage (baseURL and
  AccessKey header). It intentionally disables axios's default error throwing to
  let callers inspect `response.status`.
- `getBunnyPullBaseUrl()` → Resolved pull‑zone base URL (normalized, scheme
  ensured).
- `getBunnyStorageZone()` → Current storage zone name.

### Models

- `File` (Mongoose model)
  - Tracks uploader, provider, mimetype, size, path, filename, alt, `cdnUrl`,
    and encryption metadata.
  - Uses `@repo/encryption/mongoose/plugin` to exclude sensitive fields from
    re‑encryption and support envelope storage.

### Processors

- `uploadFileFromPath(filepath, pathname, options?) → Promise<File>`
  - Uploads content from a local file.
  - Automatically appends an extension to `pathname` when missing (best‑effort
    detection).
  - `options`
    - `extension?: string` forced file extension if detection undesired
    - `mime?: string` content‑type metadata to persist
    - `encrypt?: boolean` when true, content is sealed before upload and
      envelope is persisted
    - `uploader?: { id: any; model: "User" | "Client" }` metadata for uploader
      linkage

- `uploadFileFromBuffer(buffer, pathname, options?) → Promise<File>`
  - Uploads from memory Buffer. Same options and behaviors as above.

- `downloadFile(fileUrl, targetDir?, autoDecrypt = true) → Promise<string>`
  - Downloads the remote object to disk. When `autoDecrypt` is true and a
    matching `File` record indicates `isEncrypted`, the file is transparently
    decrypted with the stored envelope before writing.
  - Returns the absolute local path.

- `deleteFile(pathname) → Promise<void>`
  - Deletes a single object by key or by full CDN URL.

- `deleteFolder(prefix) → Promise<void>`
  - Recursively deletes a folder prefix using Bunny's directory delete
    semantics.

### Transformers

- `encryptBuffer(input) → Promise<{ envelope, ciphertext: Buffer }>`
- `decryptBuffer(envelope, ciphertext) → Promise<Buffer>`

## Quick Start

```ts
import {
  uploadFileFromBuffer,
  downloadFile,
  deleteFile,
} from "@repo/file-storage";
import fs from "fs/promises";

// Ensure required envs are set: BUNNY_STORAGE_ZONE_NAME, BUNNY_STORAGE_ACCESS_TOKEN, BUNNY_PULL_ZONE_URL

const pdf = await fs.readFile("./docs/sample.pdf");

// Upload (encrypted)
const file = await uploadFileFromBuffer(pdf, "invoices/2025/INV-001.pdf", {
  encrypt: true,
  mime: "application/pdf",
  uploader: { id: "6651d6b...", model: "User" },
});
console.log(file.cdnUrl);

// Download (auto-decrypts because it's encrypted and we stored the envelope)
const localPath = await downloadFile(file.cdnUrl, "./downloads");
console.log("Saved to:", localPath);

// Delete
await deleteFile("invoices/2025/INV-001.pdf");
```

## Testing

- Use `bun test` to run tests.
- Integration tests target your real Bunny Storage. Provide credentials under
  `packages/file-storage/__tests__/.env.test` (or via your shell env). With
  `NODE_ENV=test`, the harness loads `.env.test` from the `__tests__` folder.

```env
BUNNY_STORAGE_ZONE_NAME=...
BUNNY_STORAGE_ACCESS_TOKEN=...
BUNNY_PULL_ZONE_URL=...
```

- Tests constrain writes to a `__tests__/` prefix to avoid accidental
  modifications elsewhere.
- A local in‑memory MongoDB (via `mongodb-memory-server`) is used for the `File`
  model; no external DB setup required.

## Error Handling

Processors validate inputs, surface non‑2xx Bunny responses, and clean up
partial downloads on failure. Uploads and downloads are defensive about path
normalization (e.g., stripping leading slashes, normalizing full CDN URLs to
storage paths).

## Dependencies

- `axios` – HTTP client to call Bunny Storage API
- `file-type` – Best‑effort type/extension detection
- `mongoose` – File metadata persistence
- `@repo/encryption` – Sealing/unsealing envelopes and Mongoose plugin
