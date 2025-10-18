import { beforeEach, describe, expect, it, mock } from "bun:test";

const requestMock = mock(async () => new Response(null, { status: 200 }));
const fakeClient = { request: requestMock } as const;

const getFileApiInstance = mock(async () => fakeClient);
const getFileApiToken = mock(async () => "token-abc");
const warmupFileApiClient = mock(async () => {});
const resetFileApiClient = mock(() => {});

mock.module("../src/clients/fileapi", () => ({
  getFileApiInstance,
  getFileApiToken,
  warmupFileApiClient,
  resetFileApiClient,
}));

const { createFileApi, warmupFileApi, __resetFileApiForTests__ } = await import(
  "../src/api/fileapi"
);

describe("createFileApi", () => {
  beforeEach(() => {
    requestMock.mockReset();
    getFileApiToken.mockReset();
    getFileApiToken.mockImplementation(async () => "token-abc");
  });

  it("submits sanitize/validate requests with form data and auth header", async () => {
    const api = createFileApi();
    const file = new Blob(["payload"], { type: "text/plain" });

    requestMock.mockImplementationOnce(
      async () => new Response(null, { status: 202 }),
    );

    await api.sanitizeValidateMalwareScanFile({
      file,
      fileName: "sample.txt",
      webhookUrl: "https://app.example.com/hooks/fileapi",
      options: { scope_malware_scan: false },
      extraFields: { attempt: 3, inline: true },
      webhookSecurity: { skipHostResolution: true },
    });

    expect(getFileApiInstance).toHaveBeenCalledTimes(1);
    expect(getFileApiToken).toHaveBeenCalledWith();
    expect(requestMock).toHaveBeenCalledTimes(1);

    const [config] = requestMock.mock.calls[0] ?? [];
    expect(config).toBeDefined();
    expect(config.method).toBe("POST");
    expect(config.url).toBe("/tasks");
    expect(config.headers).toEqual({ authorization: "Bearer token-abc" });

    const form = config.data as FormData;
    const uploaded = form.get("file") as File;
    expect(uploaded).toBeInstanceOf(File);
    expect(uploaded.name).toBe("sample.txt");

    const parsedOptions = JSON.parse(String(form.get("options")));
    expect(parsedOptions.webhook_url).toBe(
      "https://app.example.com/hooks/fileapi",
    );
    expect(parsedOptions.scope_malware_scan).toBe(false);
    expect(parsedOptions.scope_filesize_check).toBe(true);
    expect(parsedOptions.scope_validation).toBe(true);

    expect(form.get("attempt")).toBe("3");
    expect(form.get("inline")).toBe("true");
  });

  it("requires a taskId for downloadFile", async () => {
    const api = createFileApi();

    await expect(api.downloadFile({ taskId: "" })).rejects.toThrow(
      "taskId is required",
    );
  });

  it("requests downloads with encoded task id", async () => {
    const api = createFileApi();

    await api.downloadFile({ taskId: "task id with spaces" });

    const [config] = requestMock.mock.calls.slice(-1)[0] ?? [];
    expect(config.url).toBe("/files/task%20id%20with%20spaces");
    expect(config.headers).toEqual({ authorization: "Bearer token-abc" });
    expect(config.method).toBe("GET");
  });

  it("requires a file when validating signatures", async () => {
    const api = createFileApi();

    await expect(
      api.validateSignature({ file: undefined as any }),
    ).rejects.toThrow("file is required for validateSignature");
  });

  it("posts multipart data when validating signatures", async () => {
    const api = createFileApi();

    requestMock.mockImplementationOnce(
      async () => new Response(null, { status: 200 }),
    );

    await api.validateSignature({
      file: new Blob(["signature"], { type: "application/pdf" }),
      fileName: "signed.pdf",
    });

    const [config] = requestMock.mock.calls[0] ?? [];
    expect(config.url).toBe("/files/signatures");
    const form = config.data as FormData;
    const uploaded = form.get("file") as File;
    expect(uploaded.name).toBe("signed.pdf");
  });

  it("supports injected client and token provider overrides", async () => {
    const customRequest = mock(async () => new Response(null, { status: 204 }));
    const customClient = { request: customRequest } as const;
    const customTokenProvider = {
      getToken: mock(async () => "override-token"),
    };

    getFileApiInstance.mockReset();
    getFileApiToken.mockReset();

    const api = createFileApi({
      client: customClient as any,
      tokenProvider: customTokenProvider,
    });

    await api.downloadFile({ taskId: "abc" });

    expect(customTokenProvider.getToken).toHaveBeenCalledTimes(1);
    expect(customRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "/files/abc",
        headers: { authorization: "Bearer override-token" },
      }),
    );
    expect(getFileApiInstance).not.toHaveBeenCalled();
    expect(getFileApiToken).not.toHaveBeenCalled();
  });
});

describe("warmupFileApi", () => {
  it("delegates to the client warmup guard", async () => {
    warmupFileApiClient.mockReset();
    warmupFileApiClient.mockImplementation(async () => {});

    await warmupFileApi();
    expect(warmupFileApiClient).toHaveBeenCalledTimes(1);
  });
});

describe("__resetFileApiForTests__", () => {
  it("resets the underlying client guard", () => {
    resetFileApiClient.mockReset();
    __resetFileApiForTests__();

    expect(resetFileApiClient).toHaveBeenCalledTimes(1);
  });
});
