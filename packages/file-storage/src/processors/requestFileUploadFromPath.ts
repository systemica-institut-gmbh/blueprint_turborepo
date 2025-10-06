import { readFile } from "fs/promises";

import { createRequestFileUploadFromBufferProcessor } from "./requestFileUploadFromBuffer";
import {
  requestFileUploadFromPathInputSchema,
  type RequestFileUploadFromPathInput,
} from "../schemas/files";

export function createRequestFileUploadFromPathProcessor() {
  const requestFromBuffer = createRequestFileUploadFromBufferProcessor();

  return async function requestFileUploadFromPath(
    input: RequestFileUploadFromPathInput,
  ) {
    const parsed = requestFileUploadFromPathInputSchema.parse(input);
    const buffer = await readFile(parsed.filePath);

    return requestFromBuffer({
      ...parsed,
      buffer,
    });
  };
}

