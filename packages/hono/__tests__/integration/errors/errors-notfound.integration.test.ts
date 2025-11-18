import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { Hono } from "hono";
import { app as baseApp } from "../../../src";

/**
 * Integration: error handling and not-found behavior.
 * Fresh test app mounts the exported app; custom handlers are scoped by prefix.
 */

const prefix = "/it/errors";

// Route that throws
const t = new Hono();
t.route("/", baseApp);
t.get(`${prefix}/boom`, () => {
  throw new Error("Kaboom");
});

// Global error handler that returns JSON only for our prefix
t.onError((err, c) => {
  if (c.req.path.startsWith(prefix)) {
    return c.json({ error: "internal", message: err.message }, 500);
  }
  return new Response("Internal Server Error", { status: 500 });
});

// Custom notFound handler (will catch unknown routes)
t.notFound((c) => {
  if (c.req.path.startsWith(prefix)) {
    return c.json({ error: "not_found" }, 404);
  }
  return c.text("Not Found", 404);
});

let server: ReturnType<typeof Bun.serve>;
let baseUrl: string;

/** Start a real HTTP server on an ephemeral port for this suite */
beforeAll(() => {
  server = Bun.serve({ fetch: t.fetch, port: 0 });
  baseUrl = `http://localhost:${server.port}`;
});

/** Stop the server after the suite completes */
afterAll(() => {
  server.stop();
});

describe("integration: errors & not found", () => {
  it("returns 500 with onError for thrown route", async () => {
    const res = await fetch(`${baseUrl}${prefix}/boom`);
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("internal");
  });

  it("returns 404 with custom notFound for unknown path", async () => {
    const res = await fetch(`${baseUrl}${prefix}/does-not-exist`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
  });
});


