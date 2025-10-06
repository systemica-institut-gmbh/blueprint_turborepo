import { describe, it, expect } from "bun:test";
import type { RequestConfig } from "@repo/https";
import {
  createDeleteObjectProcessor,
  createGetObjectProcessor,
  createPutObjectProcessor,
  createStorageClient,
} from "../src";

describe("processors", () => {
  it("getObjectProcessor forwards to client with validated input", async () => {
    const requests: RequestConfig[] = [];
    const http = {
      request: async (config: RequestConfig) => {
        requests.push(config);
        return new Response("ok", { status: 200 });
      },
    } as any;
    const client = createStorageClient({ http });
    const processor = createGetObjectProcessor({ client });

    const response = await processor({ key: "file.txt" });

    expect(response.status).toBe(200);
    expect(requests).toHaveLength(1);
    expect(requests[0]?.url).toBe("file.txt");
  });

  it("deleteObjectProcessor propagates headers and signal", async () => {
    const requests: RequestConfig[] = [];
    const http = {
      request: async (config: RequestConfig) => {
        requests.push(config);
        return new Response(null, { status: 204 });
      },
    } as any;
    const client = createStorageClient({ http });
    const processor = createDeleteObjectProcessor({ client });
    const controller = new AbortController();

    const response = await processor({
      key: "nested/file.txt",
      headers: { Authorization: "token" },
      request: { signal: controller.signal },
    });

    expect(response.status).toBe(204);
    expect(requests).toHaveLength(1);
    const cfg = requests[0];
    expect(cfg?.url).toBe("nested/file.txt");
    expect(new Headers(cfg?.headers).get("Authorization")).toBe("token");
    expect(cfg?.signal).toBe(controller.signal);
  });

  it("putObjectProcessor attaches content-type and checksum", async () => {
    const requests: RequestConfig[] = [];
    const http = {
      request: async (config: RequestConfig) => {
        requests.push(config);
        return new Response(null, { status: 201 });
      },
    } as any;
    const client = createStorageClient({ http });
    const processor = createPutObjectProcessor({ client });
    const body = new Blob(["hello"], { type: "text/plain" });

    const response = await processor({
      key: "upload.txt",
      body,
      contentType: "text/plain",
      checksum: "abc",
    });

    expect(response.status).toBe(201);
    expect(requests).toHaveLength(1);
    const cfg = requests[0];
    const headers = new Headers(cfg?.headers);
    expect(headers.get("Content-Type")).toBe("text/plain");
    expect(headers.get("Content-MD5")).toBe("abc");
  });

  it("rejects invalid key via schema", async () => {
    const processor = createGetObjectProcessor({
      client: createStorageClient({
        http: {
          request: async () => new Response("ok"),
        } as any,
      }),
    });

    await expect(processor({ key: "" } as any)).rejects.toThrow();
  });
});
