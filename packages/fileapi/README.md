# fileapi

Configurable client for the internal FileAPI service.

## Install

This is a workspace package. It uses Bun.

## Usage

```ts
import { FileApiClient } from "fileapi";

const client = new FileApiClient({
  baseUrl: "http://localhost:3888",
  auth: { type: "bearer", token: "YOUR_JWT_TOKEN" },
  defaultScopes: { scope_malware_scan: true },
});

await client.health();
const features = await client.features();

// Create general task
const scheduled = await client.createTask({
  file: new Blob(["hello"], { type: "text/plain" }),
  processing_options: { scope_ocr: true, ocr_language: "en" },
});

const status = await client.getTaskStatus(scheduled.task_id);

// Download result
const blob = await client.downloadResult(scheduled.task_id);

// Issue token via API key
const { token } = await client.issueToken("your-api-key");

// Validate signature
const validation = await client.validateSignature(blob);
```

## Configuration

- baseUrl: service base URL
- auth: `none` | `apiKey` | `bearer`
- defaultScopes: merged into each request options
- requestTimeoutMs: timeout per request

# fileapi

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.2.21. [Bun](https://bun.com)
is a fast all-in-one JavaScript runtime.
