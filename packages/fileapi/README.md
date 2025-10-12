# fileapi

Configurable client for the internal FileAPI service.

## Install

This is a workspace package. It uses Bun.

## Usage

```ts
import { FileApiClient } from "fileapi";

const client = new FileApiClient({
  baseUrl: "http://localhost:3888",
  // Either provide a bearer token directly...
  auth: { type: "bearer", token: "YOUR_JWT_TOKEN" },
  // ...or set FILEAPI_API_KEY in env and keep autoAuthenticate: true (default)
  // to exchange for a bearer token on startup (fire-and-forget).
  defaultScopes: { scope_malware_scan: true },
  // requestTimeoutMs: 60_000,
  // autoAuthenticate: true,
});

await client.health();
const features = await client.features();

// Create general task
const scheduled = await client.createTask(
  {
    file: new Blob(["hello"], { type: "text/plain" }),
    processing_options: { scope_ocr: true, ocr_language: "en" },
  },
  // All methods accept an optional AbortSignal
  // { signal: abortController.signal }
);

const status = await client.getTaskStatus(scheduled.task_id);

// Download result (returns ArrayBuffer). Convert to Blob in browsers.
const buf = await client.downloadResult(scheduled.task_id);
const blob =
  typeof Blob !== "undefined" ? new Blob([buf]) : (buf as ArrayBuffer);

// Issue token via API key
const { token } = await client.issueToken("your-api-key");

// Or authenticate the client and set bearer token on the instance
await client.authenticate("your-api-key");

// Validate signature
const validation = await client.validateSignature(blob);
```

## Configuration

- **baseUrl**: service base URL. Default: `http://localhost:3888`.
- **auth**:
  `{ type: "none" } | { type: "apiKey", apiKey } | { type: "bearer", token }`.
  Default: `none`.
- **defaultScopes**: merged into each request's `processing_options`/`options`.
- **requestTimeoutMs**: axios timeout per request. Default: `60000`.
- **apiKeyEnvVar**: env var name to read API key from. Default:
  `FILEAPI_API_KEY`.
- **autoAuthenticate**: when `true` (default), constructor will attempt to
  exchange the API key from `apiKeyEnvVar` for a bearer token (fire-and-forget).
  Set to `false` to disable.
- Each method accepts an optional `{ signal?: AbortSignal }` for cancellation.

## Notes

- The client now owns its own HTTP instance per `FileApiClient`. There is no
  shared global state.
- Multipart uploads do not set `Content-Type` manually; the runtime sets the
  boundary automatically.
- `downloadResult` returns `ArrayBuffer` for cross-runtime correctness
  (Bun/Node/Browser). Convert to `Blob` only where needed (typically in the
  browser).

## Tests

```bash
bun test
```
