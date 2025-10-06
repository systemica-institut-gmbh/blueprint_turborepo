# https-fileapi

This project exposes a hardened File API client built on `@repo/https`, plus
ready-made processors for common operations.

## Highlights

- Centralized retries, timeout, and error handling via `@repo/https`
- Zod-validated processors for health, feature listing, task creation, processor
  tasks, status polling, download, signature validation, and websocket stats
- Strict public surface: consumers interact with stable processors or the
  configured client; environment helpers stay internal

## Usage

```ts
import {
  createFileApiClient,
  createTaskProcessor,
  createTaskStatusProcessor,
  createDownloadResultProcessor,
} from "@repo/https-fileapi";

const client = createFileApiClient({
  baseUrl: process.env.FILEAPI_BASE_URL,
  timeoutMs: 10_000,
  apiKey: process.env.FILEAPI_API_KEY,
});

const createTask = createTaskProcessor({ client });
const getStatus = createTaskStatusProcessor({ client });
const download = createDownloadResultProcessor({ client });

const payload = new FormData();
payload.append(
  "file",
  new Blob(["hello world"], { type: "text/plain" }),
  "example.txt",
);

const task = await createTask({ payload });
const { task_id } = await task.json();

const status = await getStatus({ taskId: task_id });
const result = await download({ taskId: task_id });
```

## Testing

```bash
bun test packages/https-fileapi
```
