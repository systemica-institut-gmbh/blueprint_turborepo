import { describe, it, expect } from "bun:test";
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
    server.stop(true);
  });
});
