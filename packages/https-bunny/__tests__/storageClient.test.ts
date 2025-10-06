import { describe, it, expect } from "bun:test";
import type {
  Instance,
  RequestConfig,
  Response as HttpsResponse,
} from "@repo/https";
import { createStorageClient } from "../src";
import type { StorageClient } from "../src";
import { createBunnyClientContext } from "../src/clients/base";
import { resetCachedBunnyHttps } from "../src/configs/bunny";
import {
  BunnyPermissionDeniedError,
  BunnyTemporaryNetworkError,
} from "../src/errors/bunny";

type RequestHandler = (config: RequestConfig) => Response | Promise<Response>;

type FakeInstance = {
  client: StorageClient;
  requests: RequestConfig[];
};

const baseOptions = {
  baseUrl: "https://storage.bunnycdn.com",
  apiKey: "secret-key",
  zone: "demo-zone",
};

const createClientWith = (
  handler: RequestHandler,
  overrides?: Partial<Parameters<typeof createStorageClient>[0]>,
): FakeInstance => {
  const requests: RequestConfig[] = [];
  const http = {
    request: async (config: RequestConfig) => {
      requests.push(config);
      return handler(config);
    },
  } as Instance;

  return {
    client: createStorageClient(
      overrides
        ? {
            ...baseOptions,
            ...overrides,
            http,
          }
        : {
            ...baseOptions,
            http,
          },
    ),
    requests,
  };
};

const headersFrom = (init: HeadersInit | undefined) =>
  init instanceof Headers ? init : new Headers(init);

const expectSingleRequest = (reqs: RequestConfig[]): RequestConfig => {
  expect(reqs).toHaveLength(1);
  const [first] = reqs;
  expect(first).toBeDefined();
  return first!;
};

describe("createStorageClient", () => {
  it("normalizes keys, encodes segments, and applies the access key header", async () => {
    const response = new Response("ok", { status: 200 });
    const { client, requests } = createClientWith(() => response);

    const result = await client.getObject("Demo-Zone/folder/ spaced file.txt");

    expect(result).toBe(response);
    const cfg = expectSingleRequest(requests);
    expect(cfg.method).toBe("GET");
    expect(cfg.url).toBe("folder/spaced%20file.txt");
    expect(cfg.raw).toBe(true);
    const headers = headersFrom(cfg.headers);
    expect(headers.get("AccessKey")).toBe(baseOptions.apiKey);
  });

  it("collapses redundant slashes and trims segments", async () => {
    const response = new Response("ok", { status: 200 });
    const { client, requests } = createClientWith(() => response);

    await client.getObject("//nested// path //file.txt   ");

    const cfg = expectSingleRequest(requests);
    expect(cfg.url).toBe("nested/path/file.txt");
  });

  it("strips the storage zone when absolute URLs are provided", async () => {
    const response = new Response("ok", { status: 200 });
    const { client, requests } = createClientWith(() => response);

    await client.getObject(
      "https://storage.bunnycdn.com/demo-zone/path/file.txt",
    );

    const cfg = expectSingleRequest(requests);
    expect(cfg.url).toBe("path/file.txt");
  });

  it("wraps shaped responses returned by interceptors into native Response", async () => {
    const shaped: HttpsResponse = {
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      data: { ok: true },
      url: "https://storage.bunnycdn.com/demo-zone/file.txt",
      config: {
        url: "file.txt",
        method: "GET",
      } as RequestConfig,
    };

    const { client } = createClientWith(() => shaped as unknown as Response);

    const res = await client.getObject("file.txt");

    expect(res).toBeInstanceOf(Response);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.get("content-type")).toBe("application/json");
  });

  it("decodes safe percent-escapes once before re-encoding", async () => {
    const response = new Response("ok", { status: 200 });
    const { client, requests } = createClientWith(() => response);

    await client.getObject("nested/encoded%20space%2a.txt");

    const cfg = expectSingleRequest(requests);
    expect(cfg.url).toBe("nested/encoded%20space%2A.txt");
  });

  it("rejects keys containing encoded slashes", async () => {
    const { client } = createClientWith(
      () => new Response("ok", { status: 200 }),
    );

    await expect(client.getObject("nested/%2Fslash.txt")).rejects.toThrow(
      "Bunny storage keys must not contain encoded slashes (%2F)",
    );
  });

  it("preserves caller headers while adding the access key", async () => {
    const response = new Response("created", { status: 201 });
    const { client, requests } = createClientWith(() => response);

    await client.putObject("file.txt", "payload", {
      headers: { "Content-Type": "text/plain" },
    });

    const {
      headers: init,
      data,
      method,
      validateStatus,
    } = expectSingleRequest(requests);
    expect(method).toBe("PUT");
    expect(validateStatus?.(201)).toBe(true);
    expect(validateStatus?.(200)).toBe(false);
    expect(data).toBe("payload");
    const headers = headersFrom(init);
    expect(headers.get("Content-Type")).toBe("text/plain");
    expect(headers.get("AccessKey")).toBe(baseOptions.apiKey);
  });

  it("ensures directory list requests keep trailing slash", async () => {
    const response = new Response("[]", { status: 200 });
    const { client, requests } = createClientWith(() => response);

    await client.list("nested/path");

    const cfg = expectSingleRequest(requests);
    expect(cfg.method).toBe("GET");
    expect(cfg.url).toBe("nested/path/");
  });

  it("preserves caller-provided trailing slash for directory lists", async () => {
    const response = new Response("[]", { status: 200 });
    const { client, requests } = createClientWith(() => response);

    await client.list("nested/path/");

    const cfg = expectSingleRequest(requests);
    expect(cfg.method).toBe("GET");
    expect(cfg.url).toBe("nested/path/");
  });

  it("defines a permissive validateStatus for head requests", async () => {
    const response = new Response(null, { status: 404 });
    const { client, requests } = createClientWith((config) => {
      expect(config.validateStatus?.(404)).toBe(true);
      return response;
    });

    const result = await client.headObject("missing.txt");

    expect(result).toBe(response);
    const cfg = expectSingleRequest(requests);
    expect(cfg.method).toBe("HEAD");
    expect(cfg.validateStatus?.(500)).toBe(true);
  });

  it("treats 200/204/404 delete responses as success", async () => {
    const response = new Response(null, { status: 204 });
    const { client, requests } = createClientWith(() => response);

    const result = await client.deleteObject("some/file.txt");

    expect(result).toBe(response);
    const request = expectSingleRequest(requests);
    expect(request.method).toBe("DELETE");
    expect(request.validateStatus?.(500)).toBe(true);
  });

  it("maps unexpected delete statuses to BunnyTemporaryNetworkError", async () => {
    const response = new Response(null, { status: 500 });
    const { client } = createClientWith(() => response);

    await expect(client.deleteObject("bad.txt")).rejects.toBeInstanceOf(
      BunnyTemporaryNetworkError,
    );
  });

  it("wraps HTTP errors using the Bunny error taxonomy", async () => {
    const httpError = Object.assign(new Error("forbidden"), { status: 403 });
    const { client } = createClientWith(() => {
      throw httpError;
    });

    await expect(client.getObject("secure.txt")).rejects.toBeInstanceOf(
      BunnyPermissionDeniedError,
    );
  });

  it("treats thrown errors without status as temporary network failures", async () => {
    const { client } = createClientWith(() => {
      throw new Error("network down");
    });

    await expect(client.getObject("any")).rejects.toBeInstanceOf(
      BunnyTemporaryNetworkError,
    );
  });

  it("allows providing a preconfigured http client without env resolution", async () => {
    const requests: RequestConfig[] = [];
    const http = {
      request: async (config: RequestConfig) => {
        requests.push(config);
        return new Response("ok", { status: 200 });
      },
    } as Instance;

    const client = createStorageClient({ http });

    const res = await client.getObject("file.txt");

    expect(res.status).toBe(200);
    expect(requests).toHaveLength(1);
    const cfg = expectSingleRequest(requests);
    expect(cfg.url).toBe("file.txt");
    const headers = headersFrom(cfg.headers);
    expect(headers.get("AccessKey")).toBeNull();
  });

  it("preserves caller-provided authentication when using a custom http client", async () => {
    const requests: RequestConfig[] = [];
    const http = {
      request: async (config: RequestConfig) => {
        requests.push(config);
        return new Response("ok", { status: 200 });
      },
    } as Instance;

    const client = createStorageClient({ http });

    await client.getObject("file.txt", {
      headers: { AccessKey: "caller-token" },
    });

    expect(requests).toHaveLength(1);
    const cfg = expectSingleRequest(requests);
    const headers = headersFrom(cfg.headers);
    expect(headers.get("AccessKey")).toBe("caller-token");
  });

  it("does not require env vars when options include zone and api key", () => {
    const originalEnv = {
      zone: process.env.BUNNY_STORAGE_ZONE_NAME,
      token: process.env.BUNNY_STORAGE_ACCESS_TOKEN,
    };

    delete process.env.BUNNY_STORAGE_ZONE_NAME;
    delete process.env.BUNNY_STORAGE_ACCESS_TOKEN;
    resetCachedBunnyHttps();

    try {
      const context = createBunnyClientContext({
        apiKey: "provided-key",
        zone: "provided-zone",
      });

      expect(context.resolved).toEqual({
        baseUrl: "https://storage.bunnycdn.com",
        apiKey: "provided-key",
        zone: "provided-zone",
      });
    } finally {
      resetCachedBunnyHttps();
      if (originalEnv.zone === undefined) {
        delete process.env.BUNNY_STORAGE_ZONE_NAME;
      } else {
        process.env.BUNNY_STORAGE_ZONE_NAME = originalEnv.zone;
      }
      if (originalEnv.token === undefined) {
        delete process.env.BUNNY_STORAGE_ACCESS_TOKEN;
      } else {
        process.env.BUNNY_STORAGE_ACCESS_TOKEN = originalEnv.token;
      }
    }
  });

  it("builds a scoped http client when partial overrides are provided", () => {
    const originalEnv = {
      zone: process.env.BUNNY_STORAGE_ZONE_NAME,
      token: process.env.BUNNY_STORAGE_ACCESS_TOKEN,
    };
    try {
      process.env.BUNNY_STORAGE_ZONE_NAME = "env-zone";
      process.env.BUNNY_STORAGE_ACCESS_TOKEN = "env-token";
      resetCachedBunnyHttps();

      const context = createBunnyClientContext({
        baseUrl: "https://uk.storage.bunnycdn.com",
      });

      expect(context.resolved).toEqual({
        baseUrl: "https://uk.storage.bunnycdn.com",
        apiKey: "env-token",
        zone: "env-zone",
      });
      const defaults = context.http.defaults;
      expect(defaults.baseURL).toBe(
        "https://uk.storage.bunnycdn.com/env-zone/",
      );
      const defaultsHeaders = headersFrom(defaults.headers);
      expect(defaultsHeaders.get("AccessKey")).toBe("env-token");
    } finally {
      resetCachedBunnyHttps();
      if (originalEnv.zone === undefined) {
        delete process.env.BUNNY_STORAGE_ZONE_NAME;
      } else {
        process.env.BUNNY_STORAGE_ZONE_NAME = originalEnv.zone;
      }
      if (originalEnv.token === undefined) {
        delete process.env.BUNNY_STORAGE_ACCESS_TOKEN;
      } else {
        process.env.BUNNY_STORAGE_ACCESS_TOKEN = originalEnv.token;
      }
    }
  });
});
