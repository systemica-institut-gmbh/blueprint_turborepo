import { describe, expect, test, beforeEach } from "bun:test";
import type { AxiosRequestConfig } from "axios";
import MockAdapter from "axios-mock-adapter";

import { FileApiClient } from "../src/services/client.ts";
import { setFileApiAuth, getFileApi } from "../src/configs/fileapi.ts";

interface Mock {
  onPost: (url: string | RegExp) => {
    reply: (
      a: number | ((config: AxiosRequestConfig) => [number, unknown]),
      b?: unknown,
    ) => void;
  };
  onGet: (url: string | RegExp) => {
    reply: (
      a: number | ((config: AxiosRequestConfig) => [number, unknown]),
      b?: unknown,
    ) => void;
  };
}
let mock: Mock;

beforeEach(() => {
  // Reset mock for each test using the cached axios instance
  const instance = getFileApi({
    baseUrl: "http://localhost:3888",
    requestTimeoutMs: 2000,
    auth: { type: "none" },
  });
  // axios-mock-adapter lacks bundled types; cast to our minimal shape
  mock = new (MockAdapter as unknown as { new (i: unknown): unknown })(
    instance,
  ) as unknown as Mock;
  setFileApiAuth({ type: "none" });
});

describe("FileApiClient authenticate()", () => {
  test("exchanges API key for token and sets bearer header", async () => {
    const client = new FileApiClient({
      baseUrl: "http://localhost:3888",
      autoAuthenticate: false,
      auth: { type: "none" },
      requestTimeoutMs: 2000,
    });

    mock.onPost("/auth/token").reply(200, { token: "jwt-token-123" });
    await client.authenticate("api-key-xyz");

    // Next request should include Authorization header
    mock.onGet("/").reply((config: AxiosRequestConfig) => {
      expect(config.headers?.Authorization).toBe("Bearer jwt-token-123");
      return [200, { status: "ok" }];
    });
    const health = await client.health();
    expect(health.status).toBe("ok");
  });
});

describe("FileApiClient tasks", () => {
  test("createTask posts multipart and returns task_id", async () => {
    const client = new FileApiClient({
      baseUrl: "http://localhost:3888",
      auth: { type: "bearer", token: "t" },
    });
    mock.onPost("/tasks").reply((config: AxiosRequestConfig) => {
      // Ensure it's multipart; not parsing body here, but header should indicate
      const contentType = String(
        config.headers?.["Content-Type"] ||
          config.headers?.["content-type"] ||
          "",
      );
      expect(contentType.toLowerCase()).toContain("multipart/form-data");
      return [200, { task_id: "abc-123" }];
    });
    const res = await client.createTask({ file: new Blob(["hi"]) });
    expect(res.task_id).toBe("abc-123");
  });

  test("getTaskStatus returns data", async () => {
    const client = new FileApiClient({
      baseUrl: "http://localhost:3888",
      auth: { type: "bearer", token: "t" },
    });
    mock
      .onGet("/tasks/abc-123")
      .reply(200, { task_id: "abc-123", status: "SUCCESS" });
    const res = await client.getTaskStatus("abc-123");
    expect(res.status).toBe("SUCCESS");
  });
});
