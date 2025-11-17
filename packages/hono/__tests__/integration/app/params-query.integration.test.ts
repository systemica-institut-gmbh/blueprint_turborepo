import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { Hono } from "hono";
import { app as baseApp } from "../../../src";

/**
 * Integration tests for path params and query parsing.
 * Use a fresh Hono instance and mount the exported app to avoid
 * mutating the shared matcher across files.
 */

/** Unique route prefix to isolate this suite's routes */
const prefix = "/it/params";

/** Fresh test app; mount base app so shared middleware still applies */
const t = new Hono();
t.route("/", baseApp);

/** Path param route: validates numeric :id */
t.get(`${prefix}/users/:id`, (c) => {
  const id = c.req.param("id");
  if (!id || isNaN(Number(id))) {
    return c.json({ error: "Invalid id" }, 400);
  }
  return c.json({ id: Number(id) });
});

/** Query param route: requires ?q=... */
t.get(`${prefix}/search`, (c) => {
  const url = new URL(c.req.url);
  const q = url.searchParams.get("q");
  if (!q) return c.json({ error: "Missing q" }, 400);
  return c.json({ q });
});

let server: ReturnType<typeof Bun.serve>;
let baseUrl: string;

/** Start real HTTP server on an ephemeral port for this suite */
beforeAll(() => {
  server = Bun.serve({ fetch: t.fetch, port: 0 });
  baseUrl = `http://localhost:${server.port}`;
});

/** Ensure server is stopped after tests */
afterAll(() => {
  server.stop();
});

describe("integration: params & query", () => {
  it("parses path params and validates", async () => {
    const ok = await fetch(`${baseUrl}${prefix}/users/123`);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ id: 123 });

    const bad = await fetch(`${baseUrl}${prefix}/users/abc`);
    expect(bad.status).toBe(400);
  });

  it("parses query params and validates", async () => {
    const ok = await fetch(`${baseUrl}${prefix}/search?q=hello`);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ q: "hello" });

    const missing = await fetch(`${baseUrl}${prefix}/search`);
    expect(missing.status).toBe(400);
  });
});
