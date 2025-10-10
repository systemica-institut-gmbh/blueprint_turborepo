import {
  requestFileUploadFromPathInputSchema,
  type RequestFileUploadFromPathInput,
} from "../schemas/files";
import {
  requestFileUploadFromBuffer,
  type RequestFileUploadFromBufferProcessorOptions,
} from "./requestFileUploadFromBuffer";

export interface RequestFileUploadFromPathProcessorOptions {
  requestFromBuffer?: typeof requestFileUploadFromBuffer;
  bufferOptions?: RequestFileUploadFromBufferProcessorOptions;
}

export async function requestFileUploadFromPath(
  input: RequestFileUploadFromPathInput,
  options: RequestFileUploadFromPathProcessorOptions = {},
) {
  const parsed = requestFileUploadFromPathInputSchema.parse(input);
  const file = Bun.file(parsed.filePath);

  const requestFromBuffer =
    options.requestFromBuffer ?? requestFileUploadFromBuffer;

  await requestFromBuffer(
    {
      ...parsed,
      buffer: file,
    },
    options.bufferOptions,
  );
}
