import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import {
  createIssueTokenProcessor,
  createProcessFileProcessor,
  createDownloadFileProcessor,
  createValidateSignatureProcessor,
  setFileApiConfig,
  resetCachedFileApi,
} from "../src";
import type { Instance } from "@repo/https";

function createMockClient(capture: (config: any) => void): Instance {
  return {
    defaults: {},
    interceptors: {
      request: {
        use() {
          return 0;
        },
        eject() {},
      },
      response: {
        use() {
          return 0;
        },
        eject() {},
      },
    },
    request: async (config: any) => {
      capture(config);
      return {
        status: 200,
        headers: new Headers(),
        data: { ok: true },
        url: config.url,
        config,
      } as any;
    },
    get: () => Promise.resolve(undefined as any),
    delete: () => Promise.resolve(undefined as any),
    head: () => Promise.resolve(undefined as any),
    options: () => Promise.resolve(undefined as any),
    post: () => Promise.resolve(undefined as any),
    put: () => Promise.resolve(undefined as any),
    patch: () => Promise.resolve(undefined as any),
  } as unknown as Instance;
}

describe("fileapi processors", () => {
  beforeEach(() => {
    resetCachedFileApi();
    setFileApiConfig({ baseUrl: "https://fileapi.example.com" });
  });

  it("issues a token with correct header", async () => {
    const capsules: any[] = [];
    const client = createMockClient((config) => capsules.push(config));

    const issueToken = createIssueTokenProcessor({ client });
    const res = await issueToken({ apiKey: "secret" });
    expect(res.status).toBe(200);
    expect(capsules[0].url).toBe("https://fileapi.example.com/auth/token");
    expect(capsules[0].headers["X-API-Key"]).toBe("secret");
  });

  it("sends webhook url through options", async () => {
    const capsules: any[] = [];
    const client = createMockClient((config) => capsules.push(config));

    const processFile = createProcessFileProcessor({
      client,
      webhookSecurity: { skipHostResolution: true },
    });
    await processFile({
      authToken: "token",
      webhookUrl: "https://callback.example.com/hook",
    });
    const config = capsules[0];
    expect(config.url).toBe("https://fileapi.example.com/tasks");
    expect(config.headers.Authorization).toBe("Bearer token");
    const body = config.data as FormData;
    const options = body.get("options");
    expect(options).toBe(
      JSON.stringify({ webhook_url: "https://callback.example.com/hook" }),
    );
  });

  it("allows IPv6 literal webhook URLs when allowlisted", async () => {
    const capture: any[] = [];
    const client = createMockClient((config) => capture.push(config));

    const processFile = createProcessFileProcessor({
      client,
      webhookSecurity: {
        allowedIps: ["[2001:db8::5]"],
        skipHostResolution: true,
      },
    });

    await processFile({
      authToken: "token",
      webhookUrl: "https://[2001:db8::5]/callback",
    });

    expect(capture).toHaveLength(1);
    const options = (capture[0].data as FormData).get("options");
    expect(options).toBe(
      JSON.stringify({ webhook_url: "https://[2001:db8::5]/callback" }),
    );
  });

  it("requests download with correct path", async () => {
    const capture: any[] = [];
    const client = createMockClient((config) => capture.push(config));

    const download = createDownloadFileProcessor({ client });
    await download({ authToken: "token", taskId: "task-1" });
    const config = capture[0];
    expect(config.url).toBe("https://fileapi.example.com/files/task-1");
    expect(config.headers.Authorization).toBe("Bearer token");
  });

  it("validates signature via multipart", async () => {
    const capture: any[] = [];
    const client = createMockClient((config) => capture.push(config));

    const validateSignature = createValidateSignatureProcessor({ client });
    await validateSignature({
      authToken: "token",
      file: new Blob(["content"], { type: "application/pdf" }),
      fileName: "doc.pdf",
    });

    const config = capture[0];
    expect(config.url).toBe("https://fileapi.example.com/files/signatures");
    expect(config.headers.Authorization).toBe("Bearer token");
    const form = config.data as FormData;
    expect(form.has("file")).toBe(true);
  });
});
