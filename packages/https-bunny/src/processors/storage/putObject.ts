import type { StorageClient } from "../../clients/storage/bunny";
import { createStorageClient } from "../../clients/storage/bunny";
import {
  putObjectInputSchema,
  type PutObjectInput,
} from "../../schemas/storage/bunny";

export interface PutObjectProcessorOptions {
  client?: StorageClient;
}

const checksumHeader = "Content-MD5";

export function createPutObjectProcessor(
  options: PutObjectProcessorOptions = {},
) {
  const client = options.client ?? createStorageClient();

  return async function putObjectProcessor(
    input: PutObjectInput,
  ): Promise<Response> {
    const parsed = putObjectInputSchema.parse(input);
    const {
      key,
      body,
      headers: rawHeaders,
      contentType,
      checksum,
      request,
    } = parsed;
    const headers = new Headers(rawHeaders);

    if (contentType && !headers.has("Content-Type")) {
      headers.set("Content-Type", contentType);
    }

    if (checksum && !headers.has(checksumHeader)) {
      headers.set(checksumHeader, checksum);
    }

    return client.putObject(key, body, {
      headers,
      signal: request.signal,
    });
  };
}

export type PutObjectProcessor = ReturnType<typeof createPutObjectProcessor>;
