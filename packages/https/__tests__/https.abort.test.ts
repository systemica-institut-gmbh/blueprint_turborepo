import { describe, expect, it } from "bun:test";

import { createHttps, isHttpsError } from "../src";

describe("abort via external signal", () => {
  it("aborts when external signal aborts", async () => {
    const server = Bun.serve({
      port: 0,
      async fetch() {
        await new Promise((r) => setTimeout(r, 100));
        return new Response("late", { status: 200 });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({ baseURL });
    const ac = new AbortController();
    setTimeout(
      () => ac.abort(new DOMException("AbortError", "AbortError")),
      10,
    );
    let caught: unknown;
    try {
      await http.get("/slow", { signal: ac.signal });
    } catch (e) {
      caught = e;
    }
    expect(isHttpsError(caught)).toBe(true);
    expect((caught as Error).name).toBe("AbortError");
    server.stop(true);
  });

  it("aborts during retry when external signal aborts", async () => {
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
      retry: { retries: 1, baseDelayMs: 1, jitterRatio: 0 },
    });
    const ac = new AbortController();
    const run = http.get("/retry", { signal: ac.signal });
    setTimeout(
      () => ac.abort(new DOMException("AbortError", "AbortError")),
      10,
    );
    let caught: unknown;
    try {
      await run;
    } catch (e) {
      caught = e;
    }
    expect(isHttpsError(caught)).toBe(true);
    expect((caught as Error).name).toBe("AbortError");
    expect(calls).toBeGreaterThanOrEqual(1);
    server.stop(true);
  });
});
