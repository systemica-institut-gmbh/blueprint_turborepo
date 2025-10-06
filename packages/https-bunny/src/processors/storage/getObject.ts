import type { StorageClient } from "../../clients/storage/bunny";
import { createStorageClient } from "../../clients/storage/bunny";
import {
  getObjectInputSchema,
  type GetObjectInput,
} from "../../schemas/storage/bunny";

export interface GetObjectProcessorOptions {
  client?: StorageClient;
}

export function createGetObjectProcessor(
  options: GetObjectProcessorOptions = {},
) {
  const client = options.client ?? createStorageClient();

  return async function getObjectProcessor(
    input: GetObjectInput,
  ): Promise<Response> {
    const parsed = getObjectInputSchema.parse(input);
    const { key, headers, request } = parsed;
    return client.getObject(key, {
      headers,
      signal: request.signal,
    });
  };
}

export type GetObjectProcessor = ReturnType<typeof createGetObjectProcessor>;
