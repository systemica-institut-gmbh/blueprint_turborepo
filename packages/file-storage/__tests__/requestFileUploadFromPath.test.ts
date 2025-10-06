import { Buffer } from "node:buffer";

import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";

import {
  createRequestFileUploadFromPathProcessor,
  type RequestFileUploadFromPathProcessorOptions,
} from "../src/processors/requestFileUploadFromPath";

function createTestDependencies(
  overrides: Partial<RequestFileUploadFromPathProcessorOptions> = {},
) {
  const requestFromBuffer = mock(async () => undefined);

  const processor = createRequestFileUploadFromPathProcessor({
    requestFromBuffer: requestFromBuffer as any,
    ...overrides,
  });

  return { processor, requestFromBuffer };
}

describe("createRequestFileUploadFromPathProcessor", () => {
  const originalWebhookUrl = process.env.FILEAPI_WEBHOOK_BASE_URL;
  const originalServiceToken = process.env.FILEAPI_SERVICE_TOKEN;

  beforeEach(() => {
    process.env.FILEAPI_WEBHOOK_BASE_URL =
      "https://example.com/webhook-handler";
    process.env.FILEAPI_SERVICE_TOKEN = "test-token";
  });

  afterEach(() => {
    process.env.FILEAPI_WEBHOOK_BASE_URL = originalWebhookUrl;
    process.env.FILEAPI_SERVICE_TOKEN = originalServiceToken;
  });

  it("reads the file and forwards to buffer processor", async () => {
    const { processor, requestFromBuffer } = createTestDependencies();
    const tmpPath = `./__tests__/tmp-upload-${Date.now()}.txt`;
    await Bun.write(tmpPath, "payload");

    try {
      await processor({
        filePath: tmpPath,
        targetPath: "uploads/tmp.json",
      });

      expect(requestFromBuffer).toHaveBeenCalledTimes(1);
      const arg = requestFromBuffer.mock.calls[0]?.[0];
      expect(arg?.targetPath).toBe("uploads/tmp.json");
      expect(arg?.buffer).toBeInstanceOf(Buffer);
    } finally {
      await Bun.remove(tmpPath).catch(() => undefined);
    }
  });

  it("can reuse default buffer processor when none provided", async () => {
    const mockBufferProcessor = mock(
      async () => new Response(null, { status: 200 }),
    );
    const processor = createRequestFileUploadFromPathProcessor({
      processFile: mockBufferProcessor as any,
      idFactory: () => "id",
    });
    await Bun.write("./file.tmp", "content");

    try {
      await processor({
        filePath: "./file.tmp",
        targetPath: "uploads/path.txt",
      });

      expect(mockBufferProcessor).toHaveBeenCalledTimes(1);
    } finally {
      await Bun.remove("./file.tmp").catch(() => undefined);
    }
  });
});
