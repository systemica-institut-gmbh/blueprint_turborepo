import { describe, expect, it } from "bun:test";

import { createHttps, isHttpsError } from "../src";

describe("timeout", () => {
  it("aborts when timeout reached", async () => {
    const server = Bun.serve({
      port: 0,
      async fetch() {
        await new Promise((r) => setTimeout(r, 100));
        return new Response("late", { status: 200 });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({ baseURL, timeout: 10 });
    let caught: unknown;
    try {
      await http.get("/slow");
    } catch (e) {
      caught = e;
    }
    expect(isHttpsError(caught)).toBe(true);
    server.stop(true);
  });

  it("enforces timeout across retries", async () => {
    let calls = 0;
    const server = Bun.serve({
      port: 0,
      async fetch() {
        calls++;
        if (calls === 1) {
          return new Response("retry", { status: 500 });
        }
        await new Promise((r) => setTimeout(r, 100));
        return new Response("late", { status: 200 });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({
      baseURL,
      timeout: 20,
      retry: { retries: 1, baseDelayMs: 1, jitterRatio: 0 },
    });
    let caught: unknown;
    try {
      await http.get("/retry-timeout");
    } catch (e) {
      caught = e;
    }
    expect(isHttpsError(caught)).toBe(true);
    expect((caught as Error).name).toBe("TimeoutError");
    expect(calls).toBeGreaterThanOrEqual(2);
    server.stop(true);
  });
});
