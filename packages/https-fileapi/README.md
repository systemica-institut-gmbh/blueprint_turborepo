# https-fileapi

FileAPI client built on `@repo/https` with webhook helpers from
`@repo/https-webhook`.

## Highlights

- Centralized retries, timeout, and error handling via `@repo/https`
- Ready-to-use API helpers for task submission, download, and signature
  validation
- Guarded HTTP client with cached bearer tokens and sane retry defaults
- Hardened webhook handler with Zod-validated payloads and signature
  verification
- Optional warmup helper to prime tokens during application bootstrap

## Environment

Configuration is derived from the following environment variables:

```env
# Required (defaults shown)
FILEAPI_BASE_URL=https://fileapi.rrfo.de
FILEAPI_API_KEY=...

# Optional
FILEAPI_REQUEST_TIMEOUT_MS=60000

# Webhook helpers
FILEAPI_WEBHOOK_SECRET=shared-webhook-signing-secret
```

`createFileApi()` reads these values at initialization. You can pass a custom
HTTPS client or token provider in tests if you need to stub responses.

## Usage

```ts
import {
  createFileApi,
  warmupFileApi,
  createFileApiWebhookEndpoint,
  registerFileApiWebhookRoute,
} from "@repo/https-fileapi";

await warmupFileApi();
const fileApi = createFileApi();

const response = await fileApi.sanitizeValidateMalwareScanFile({
  file: new Blob(["hello world"], { type: "text/plain" }),
  fileName: "example.txt",
  webhookUrl: "https://app.example.com/api/fileapi/webhook?job_id=123",
});

if (!response.ok) {
  throw new Error(`Task creation failed: ${await response.text()}`);
}

const download = await fileApi.downloadFile({ taskId: "task-123" });
const signature = await fileApi.validateSignature({
  file: new Blob(["signed content"], { type: "application/pdf" }),
  fileName: "signed.pdf",
});

const webhookEndpoint = createFileApiWebhookEndpoint(
  {
    secret: process.env.FILEAPI_WEBHOOK_SECRET!,
    onEvent: async (payload) => {
      console.log("FileAPI webhook", payload);
    },
  },
  {
    route: { path: "/api/fileapi/webhook" },
  },
);

export const handleWebhook = webhookEndpoint.handler;
```

To register a Hono route:

```ts
import { Hono } from "hono";
import {
  createFileApiWebhookEndpoint,
  registerFileApiWebhookRoute,
} from "@repo/https-fileapi";

const app = new Hono();
const webhook = createFileApiWebhookEndpoint({
  secret: process.env.FILEAPI_WEBHOOK_SECRET!,
  onEvent: async (payload) => {
    // handle webhook event
  },
});

registerFileApiWebhookRoute(app, {
  path: "/api/fileapi/webhook",
});

export default app;
```

## Testing

```bash
bun test packages/https-fileapi
```
