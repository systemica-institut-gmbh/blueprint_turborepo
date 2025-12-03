import { describe, expect, it } from "bun:test";

import { createHttps } from "../src";

describe("retries", () => {
  it("retries on 500 then succeeds", async () => {
    let call = 0;
    const server = Bun.serve({
      port: 0,
      fetch() {
        call++;
        if (call < 3) {
          return new Response("boom", { status: 500 });
        }
        return Response.json({ ok: true, call });
      },
    });
    const baseURL = `http://localhost:${server.port}`;

    const http = createHttps({
      baseURL,
      retry: { retries: 2, baseDelayMs: 10 },
    });
    const res = await http.get<{ ok: boolean; call: number }>("/test");
    expect(res.status).toBe(200);
    expect(res.data.ok).toBe(true);
    expect(call).toBe(3);
    server.stop(true);
  });

  it("honors Retry-After header before retrying", async () => {
    const start = performance.now();
    let call = 0;
    const server = Bun.serve({
      port: 0,
      fetch() {
        call++;
        if (call === 1) {
          return new Response("slow down", {
            status: 503,
            headers: { "Retry-After": "0.5" },
          });
        }
        return Response.json({ ok: true, call });
      },
    });
    const baseURL = `http://localhost:${server.port}`;

    const http = createHttps({
      baseURL,
      retry: { retries: 1, baseDelayMs: 10, jitterRatio: 0 },
    });

    const res = await http.get<{ ok: boolean; call: number }>("/retry-after");
    expect(res.status).toBe(200);
    expect(res.data.ok).toBe(true);
    const elapsed = performance.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(500);
    server.stop(true);
  });
});
