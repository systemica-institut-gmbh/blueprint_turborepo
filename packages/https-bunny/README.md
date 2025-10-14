# @repo/https-bunny

Bunny Storage API facade built on top of `@repo/https`.

## Highlights

- **Single entry point** – `createBunnyApi()` returns ready-to-use helpers for
  uploading, downloading, and deleting objects.
- **Opinionated configuration** – retries, timeouts, and idempotency are baked
  into the internal HTTP client so callers get safe defaults without extra
  wiring.
- **Full access to `@repo/https` features** – enhanced responses, interceptors,
  and raw streaming are preserved when desired.
- **Strict key handling** – storage keys are normalized and sanitized to avoid
  Bunny path quirks and encoded slash issues.
- **Domain-aware errors** – failures surface using the `BunnyError` taxonomy.

## Public API

```ts
import { createBunnyApi } from "@repo/https-bunny";

const bunny = createBunnyApi();
await warmupBunnyApi(); // optional: call during app bootstrap

await bunny.uploadFile({
  key: "docs/report.pdf",
  body: fileBlob,
  contentType: "application/pdf",
});

const res = await bunny.downloadFile({ key: "docs/report.pdf" });
if ("ok" in res && res.ok) {
  const data = await res.jsonSafe<{ size: number }>();
}

await bunny.deleteFile({ key: "docs/report.pdf" });
```

### Facade helpers

- `uploadFile({ key, body, contentType?, checksum?, headers?, signal?, raw? })`
- `downloadFile({ key, headers?, signal?, raw? })`
- `deleteFile({ key, headers?, signal?, raw? })`

Each helper returns an enhanced `HttpsResponse` by default so you keep helpers
like `jsonSafe()` and `assertOk()`. Pass `raw: true` to receive the native
`Response` for streaming scenarios.

### Environment variables

```env
# Required
BUNNY_STORAGE_ZONE_NAME=your-storage-zone-name
BUNNY_STORAGE_ACCESS_TOKEN=your-bunnycdn-access-key
BUNNY_PULL_ZONE_URL=https://your-pull-zone.example.com

# Optional (defaults shown)
BUNNY_STORAGE_REGION=""
BUNNY_STORAGE_BASE_HOSTNAME=storage.bunnycdn.com
```

Missing required variables raise descriptive errors during client creation.

### Key handling rules

- Keys are trimmed, leading/trailing slashes removed, and redundant separators
  collapsed.
- Encoded slashes (`%2F`) are rejected to prevent cross-directory access.
- Segments are NFC-normalized and re-encoded with strict RFC 3986 escaping.
- Directory-style requests preserve a trailing slash.

### Error taxonomy

Errors thrown by the facade originate from `BunnyError` subclasses
(`BunnyNotFoundError`, `BunnyPermissionDeniedError`, etc.), making downstream
handling straightforward.

## Testing

Run package tests with:

```sh
bun test packages/https-bunny
```
