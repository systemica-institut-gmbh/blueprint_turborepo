import type { StorageClient } from "../../clients/storage/bunny";
import { createStorageClient } from "../../clients/storage/bunny";
import {
  deleteObjectInputSchema,
  type DeleteObjectInput,
} from "../../schemas/storage/bunny";

export interface DeleteObjectProcessorOptions {
  client?: StorageClient;
}

export function createDeleteObjectProcessor(
  options: DeleteObjectProcessorOptions = {},
) {
  const client = options.client ?? createStorageClient();

  return async function deleteObjectProcessor(
    input: DeleteObjectInput,
  ): Promise<Response> {
    const parsed = deleteObjectInputSchema.parse(input);
    const { key, headers, request } = parsed;
    return client.deleteObject(key, {
      headers,
      signal: request.signal,
    });
  };
}

export type DeleteObjectProcessor = ReturnType<
  typeof createDeleteObjectProcessor
>;
