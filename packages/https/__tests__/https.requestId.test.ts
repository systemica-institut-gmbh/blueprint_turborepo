import { describe, expect, it } from "bun:test";

import { createHttps, isHttpsError } from "../src";

describe("requestId extraction", () => {
  it("populates requestId from x-request-id on error", async () => {
    const server = Bun.serve({
      port: 0,
      fetch() {
        return new Response("boom", {
          status: 500,
          headers: { "x-request-id": "abc-123" },
        });
      },
    });
    const baseURL = `http://localhost:${server.port}`;
    const http = createHttps({
      baseURL,
      retry: { retries: 0, baseDelayMs: 1 },
    });
    let caught: unknown;
    try {
      await http.get("/err");
    } catch (e) {
      caught = e;
    }
    expect(isHttpsError(caught)).toBe(true);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect((caught as any).requestId).toBe("abc-123");
    server.stop(true);
  });
});
