import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { Hono } from "hono";

import { app as baseApp } from "../../../src";

/**
 * Integration: middleware pipeline (Auth + CORS) on a real server.
 * Fresh Hono instance per file; mount the exported app to inherit shared bits.
 */

const prefix = "/it/mw";

const t = new Hono();
t.route("/", baseApp);

// Auth middleware: require Authorization: Bearer valid
t.use(`${prefix}/*`, async (c, next) => {
  if (c.req.path.endsWith("/public") || c.req.method === "OPTIONS") {
    return next();
  }
  const auth = c.req.header("authorization");
  if (auth !== "Bearer valid") {
    return c.json({ error: "Unauthorized" }, 401);
  }
  await next();
});

// Minimal CORS
t.use(`${prefix}/*`, async (c, next) => {
  c.header("Access-Control-Allow-Origin", "*");
  c.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  c.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (c.req.method === "OPTIONS") {
    return c.body(null, 204);
  }
  await next();
});

t.get(`${prefix}/public`, (c) => c.json({ ok: true }));
t.get(`${prefix}/protected`, (c) => c.json({ secret: "shh" }));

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

describe("integration: middleware auth & CORS", () => {
  it("CORS preflight returns headers", async () => {
    const res = await fetch(`${baseUrl}${prefix}/public`, {
      method: "OPTIONS",
      headers: { "Access-Control-Request-Method": "GET" },
    });
    expect([200, 204]).toContain(res.status);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("public route is accessible without auth", async () => {
    const res = await fetch(`${baseUrl}${prefix}/public`);
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(await res.json()).toEqual({ ok: true });
  });

  it("protected route requires valid bearer token", async () => {
    const noAuth = await fetch(`${baseUrl}${prefix}/protected`);
    expect(noAuth.status).toBe(401);

    const badAuth = await fetch(`${baseUrl}${prefix}/protected`, {
      headers: { authorization: "Bearer nope" },
    });
    expect(badAuth.status).toBe(401);

    const ok = await fetch(`${baseUrl}${prefix}/protected`, {
      headers: { authorization: "Bearer valid" },
    });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ secret: "shh" });
  });
});
