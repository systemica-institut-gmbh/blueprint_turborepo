import { afterEach, beforeEach, describe, expect, it } from "bun:test";

import { resolveEnvFileApiConfig } from "../src/configs/fileapi";

const REQUIRED_ENV = {
  FILEAPI_BASE_URL: "https://fileapi.example.com/",
  FILEAPI_API_KEY: "key-123",
  FILEAPI_REQUEST_TIMEOUT_MS: "120000",
};

const setEnv = (values: Record<string, string>) => {
  for (const [key, value] of Object.entries(values)) {
    process.env[key] = value;
  }
};

const unsetEnv = (keys: string[]) => {
  for (const key of keys) {
    delete process.env[key];
  }
};

describe("resolveEnvFileApiConfig", () => {
  beforeEach(() => {
    unsetEnv(
      Object.keys(process.env).filter((key) => key.startsWith("FILEAPI")),
    );
  });

  afterEach(() => {
    unsetEnv(
      Object.keys(process.env).filter((key) => key.startsWith("FILEAPI")),
    );
  });

  it("normalizes base url and parses timeout", () => {
    setEnv(REQUIRED_ENV);

    const config = resolveEnvFileApiConfig();

    expect(config.baseUrl).toBe("https://fileapi.example.com");
    expect(config.apiKey).toBe("key-123");
    expect(config.requestTimeoutMs).toBe(120000);
  });

  it("uses defaults when optional env vars are absent", () => {
    setEnv({
      FILEAPI_BASE_URL: "https://preferred.example.com",
      FILEAPI_API_KEY: "key-123",
    });

    const config = resolveEnvFileApiConfig();

    expect(config.baseUrl).toBe("https://preferred.example.com");
    expect(config.requestTimeoutMs).toBe(60000);
    expect(config.apiKey).toBe("key-123");
  });

  it("rejects empty base url", () => {
    setEnv({ FILEAPI_BASE_URL: "   ", FILEAPI_API_KEY: "key-123" });

    expect(() => resolveEnvFileApiConfig()).toThrow(
      "FILEAPI_BASE_URL is not set",
    );
  });

  it("rejects invalid timeout", () => {
    setEnv({
      FILEAPI_BASE_URL: "https://fileapi.example.com",
      FILEAPI_REQUEST_TIMEOUT_MS: "-5",
      FILEAPI_API_KEY: "key-123",
    });

    expect(() => resolveEnvFileApiConfig()).toThrow(
      "FILEAPI_REQUEST_TIMEOUT_MS must be a positive number",
    );
  });

  it("requires an API key", () => {
    setEnv({ FILEAPI_BASE_URL: "https://fileapi.example.com" });

    expect(() => resolveEnvFileApiConfig()).toThrow(
      "FILEAPI_API_KEY is not set",
    );
  });
});
