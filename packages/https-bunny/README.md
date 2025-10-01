# @repo/https-bunny

BunnyCDN Edge Storage helpers built on `@repo/https` (native fetch). Provides
simple upload (buffer or path), download-to-disk, and delete utilities.

## Highlights

- **BunnyCDN integration** using Storage API (`AccessKey` header)
- **Upload** from Buffer or local path
- **Download** to disk
- **Delete** single objects
- **Bun-first** runtime and tests

## Environment Variables

```env
# Required
BUNNY_STORAGE_ZONE_NAME=your-storage-zone-name
BUNNY_STORAGE_ACCESS_TOKEN=your-bunnycdn-access-key
BUNNY_PULL_ZONE_URL=https://your-pull-zone.example.com

# Optional (defaults shown)
BUNNY_STORAGE_REGION=""                  # e.g. "ny", "la", "sg"; empty => DE
BUNNY_STORAGE_BASE_HOSTNAME=storage.bunnycdn.com

# Local download target default (used when target dir not provided)
LOCAL_FILE_STORAGE_DIR=/frontend/public/components
```

If any required env is missing, helpers throw with a descriptive error.

## API

### Configs

- `getBunnyApi()` → `@repo/https` instance configured for Bunny Storage (baseURL
  and `AccessKey`).
- `getBunnyPullBaseUrl()` → normalized pull‑zone base URL with scheme.
- `getBunnyStorageZone()` → current storage zone name.

### Services

- `uploadFileFromBuffer(buffer, pathname, options?)`
  - Uploads from memory Buffer.
  - `options`
    - `extension?: string` forced file extension if detection undesired
    - `mime?: string` content‑type header
  - Returns `{ cdnUrl, path, filename, size, mimetype }`.

- `uploadFileFromPath(filepath, pathname, options?)`
  - Uploads a local file from disk with the same options/behavior as above.

- `downloadFile(fileUrl, targetDir?)`
  - Downloads to disk.
  - Returns absolute local path.

- `deleteFile(pathname)`
  - Deletes a single object by key or full CDN URL.

## Quick Start

```ts
import {
  uploadFileFromBuffer,
  uploadFileFromPath,
  downloadFile,
  deleteFile,
} from "@repo/https-bunny";

// Buffer upload
const out1 = await uploadFileFromBuffer(
  Buffer.from("hello"),
  "docs/hello.txt",
  {
    mime: "text/plain",
  },
);
console.log(out1.cdnUrl);

// Path upload
const out2 = await uploadFileFromPath("./README.md", "docs/readme.md", {
  mime: "text/markdown",
});

// Download
const saved = await downloadFile(out2.cdnUrl, "./downloads");

// Delete
await deleteFile("docs/hello.txt");
```

## Testing

- Run `bun test packages/https-bunny`.
- Integration tests target your real Bunny Storage. Provide credentials via env.
  Tests constrain writes under `__tests__/`.

```env
BUNNY_STORAGE_ZONE_NAME=...
BUNNY_STORAGE_ACCESS_TOKEN=...
BUNNY_PULL_ZONE_URL=...
```

## Notes

- Uses `@repo/https` for fetch‑native HTTP with retries/timeouts/interceptors.
- Pure BunnyCDN API implementation with no encryption/decryption logic.
