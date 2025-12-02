/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it } from "bun:test";

import { createHttps, isHttpsError } from "../src";

describe("raw mode error recovery via interceptor", () => {
  it("recovers raw by returning native Response", async () => {
    const server = Bun.serve({
      port: 0,
      fetch() {
        return new Response("nope", {
          status: 401,
          headers: { "x-request-id": "rid-1" },
        });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({
      baseURL,
      retry: { retries: 0, baseDelayMs: 1 },
    });
    http.interceptors.response.use(
      (r) => r,
      (err) => {
        if (isHttpsError(err) && err.status === 401) {
          return new Response("ok", {
            status: 200,
            headers: { "content-type": "text/plain" },
          });
        }
      },
    );
    const res = await http.request({ url: "/x", method: "GET", raw: true });
    const text = await res.text();
    expect(text).toBe("ok");
    server.stop(true);
  });

  it("recovers non-raw by returning shaped response", async () => {
    const server = Bun.serve({
      port: 0,
      fetch() {
        return new Response("fail", { status: 500 });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({
      baseURL,
      retry: { retries: 0, baseDelayMs: 1 },
    });
    http.interceptors.response.use(
      (r) => r,
      (err) => {
        if (isHttpsError(err)) {
          return {
            status: 200,
            headers: new Headers(),
            data: { ok: true },
            url: err.config.url,
            config: err.config,
          } as any;
        }
      },
    );
    const res = await http.get("/y");
    expect(res.status).toBe(200);
    expect((res.data as any).ok).toBe(true);
    const enhanced = res as any;
    expect(enhanced.ok).toBe(true);
    expect(await enhanced.jsonSafe()).toEqual({ ok: true });
    expect(await enhanced.textSafe()).toBe(JSON.stringify({ ok: true }));
    expect(() => enhanced.assertOk()).not.toThrow();
    server.stop(true);
  });
});
