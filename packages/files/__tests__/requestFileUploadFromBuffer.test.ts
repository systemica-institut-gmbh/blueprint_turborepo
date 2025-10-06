import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";

import {
  createRequestFileUploadFromBufferProcessor,
  type RequestFileUploadFromBufferProcessorOptions,
} from "../src/processors/requestFileUploadFromBuffer";

function createTestDependencies(
  overrides: Partial<RequestFileUploadFromBufferProcessorOptions> = {},
) {
  const responseBody = new Response("ok", { status: 200 });
  const processFile = mock((input: any) => Promise.resolve(responseBody));
  const idFactory = mock(() => "generated-id");

  const processor = createRequestFileUploadFromBufferProcessor({
    processFile,
    idFactory,
    ...overrides,
  });

  return { processor, processFile, idFactory, responseBody };
}

describe("createRequestFileUploadFromBufferProcessor", () => {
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

  it("sends a FileAPI process request with derived defaults", async () => {
    const { processor, processFile, idFactory } = createTestDependencies();

    await processor({
      buffer: Buffer.from("hello"),
      targetPath: "uploads/example.txt",
    });

    expect(idFactory).toHaveBeenCalledTimes(1);
    expect(processFile).toHaveBeenCalledTimes(1);
    const arg = processFile.mock.calls[0]?.[0];
    expect(arg?.authToken).toBe("test-token");
    expect(arg?.webhookUrl).toContain("job_id=generated-id");
    expect(arg?.options).toEqual({
      scope_filesize_check: true,
      scope_malware_scan: true,
      scope_validation: true,
    });
    expect(arg?.extraFields).toMatchObject({
      job_id: "generated-id",
      target_path: "uploads/example.txt",
      encrypt: false,
      mime: "application/octet-stream",
    });
    expect(arg?.file).toBeInstanceOf(Blob);
  });

  it("keeps provided job id and merges extra fields without overriding defaults", async () => {
    const { processor, processFile, idFactory } = createTestDependencies();

    await processor({
      buffer: Buffer.from("data"),
      targetPath: "uploads/file.txt",
      extraFields: {
        job_id: "existing-id",
        custom: "value",
      },
      encrypt: true,
      mime: "text/plain",
      fileName: "myfile.txt",
      scopes: ["custom_scope"],
      uploader: { id: "123", model: "User" },
    });

    expect(idFactory).not.toHaveBeenCalled();
    expect(processFile).toHaveBeenCalledTimes(1);
    const arg = processFile.mock.calls[0]?.[0];
    expect(arg?.extraFields).toMatchObject({
      job_id: "existing-id",
      target_path: "uploads/file.txt",
      encrypt: true,
      mime: "text/plain",
      custom: "value",
      uploader_id: "123",
      uploader_model: "User",
      original_file_name: "myfile.txt",
    });
    expect(arg?.options).toEqual({ scope_custom_scope: true });
  });

  it("throws with response details when FileAPI returns a non-ok response", async () => {
    const errorResponse = new Response("bad", {
      status: 400,
      statusText: "Bad",
    });
    const { processor } = createTestDependencies({
      processFile: async () => errorResponse,
      idFactory: () => "id",
    });

    await expect(
      processor({
        buffer: Buffer.from([]),
        targetPath: "uploads/error.txt",
      }),
    ).rejects.toThrow("FileAPI task request failed (400 Bad): bad");
  });
});
