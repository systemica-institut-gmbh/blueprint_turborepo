# @repo/files

File storage and management package for the Blueprint Turborepo. It provides
first‑class BunnyCDN integration, mandatory at‑rest encryption, Mongo‑backed
file metadata, and convenient processors for uploading, downloading, and
cleanup.

## Highlights

- **BunnyCDN integration** with configurable region and pull‑zone base URL
- **Two upload modes**: from local path or from Buffer
- **Mandatory encryption at rest** using `@repo/encryption` (envelope sealed and
  stored with file metadata)
- **Mongo‑backed metadata** via a `File` Mongoose model
- **Safe deletion** of single files and whole folder prefixes
- **Robust download** with optional auto‑decrypt
- **Bun‑first** runtime and testing

## Directory Structure

```
src/
├── models/
│   └── file.ts           # Mongoose File model with encryption plugin
└── processors/
    ├── deleteFile.ts     # Delete a single object via @repo/https-bunny
    ├── downloadFile.ts   # Download to local filesystem (with optional auto-decrypt)
    ├── finalizeFileUpload.ts
    ├── requestFileUploadFromBuffer.ts
    ├── requestFileUploadFromPath.ts
    └── index.ts
└── utils/
    └── encryption.ts     # encryptBuffer/decryptBuffer helpers
```

## Environment Variables

The processors auto-configure themselves from environment variables (Bun loads
`.env` files automatically). Set the following in your deployment (Kubernetes
secrets, External Secrets Operator, etc.):

### Bunny Storage

```env
# Required
BUNNY_STORAGE_ZONE_NAME=your-storage-zone-name
BUNNY_STORAGE_ACCESS_TOKEN=your-bunnycdn-access-key
BUNNY_PULL_ZONE_URL=https://your-pull-zone.example.com

# Optional (defaults shown)
BUNNY_STORAGE_REGION=""                  # e.g. "ny", "la", "sg"; empty => DE
BUNNY_STORAGE_BASE_HOSTNAME=storage.bunnycdn.com
```

### FileAPI

```env
# Required for task submission + download
FILEAPI_API_KEY=service-api-key
FILEAPI_WEBHOOK_BASE_URL=https://your-app.example.com/api/fileapi/webhook
FILEAPI_WEBHOOK_SECRET=fileapi-webhook-signing-secret
FILEAPI_BASE_URL=https://fileapi.rrfo.de
FILEAPI_REQUEST_TIMEOUT_MS=60000
```

Consumers should initialise the `@repo/https-fileapi` facade (defaults use the
variables above) and expose a webhook endpoint using the provided handler to
download results.

### Local file target (optional)

```env
LOCAL_FILE_STORAGE_DIR=/frontend/public/components
```

If any required value is missing, the helpers throw descriptive errors during
initialization.

## API Reference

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
import { uploadFileFromBuffer, downloadFile, deleteFile } from "@repo/files";
import fs from "fs/promises";

// Ensure required envs are set: BUNNY_STORAGE_ZONE_NAME, BUNNY_STORAGE_ACCESS_TOKEN, BUNNY_PULL_ZONE_URL

const pdf = await fs.readFile("./docs/sample.pdf");

// Submit to FileAPI (facade handles auth + defaults)
const fileApi = createFileApi();
await fileApi.sanitizeValidateMalwareScanFile({
  file: new Blob([pdf], { type: "application/pdf" }),
  fileName: "INV-001.pdf",
  webhookUrl: "https://app.example.com/api/fileapi/webhook?job_id=123",
});

// Expose webhook (Hono example)
const app = new Hono();
fileApi.registerWebhookRoute(app, {
  path: "/api/fileapi/webhook",
  handlerOptions: { secret: process.env.FILEAPI_WEBHOOK_SECRET! },
});
```

## Testing

- Use `bun test` to run tests.
- Integration tests target your real Bunny Storage. Provide credentials under
  `packages/files/__tests__/.env.test` (or via your shell env). With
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

- `mongoose` – File metadata persistence
- `@repo/https-bunny` – Bunny Storage client + processors (GET/PUT/DELETE/list)
- `@repo/https-fileapi` – File processing task submission + download helpers
- `@repo/encryption` – Sealing/unsealing envelopes and Mongoose plugin
