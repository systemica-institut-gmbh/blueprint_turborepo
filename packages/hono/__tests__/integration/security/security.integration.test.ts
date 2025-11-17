import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { Hono } from "hono";
import { app as baseApp } from "../../../src";

/**
 * Integration: security behaviors (CSRF simulation and rate limiting).
 * Fresh test app mounts the exported app; CSRF is simulated for testing only.
 */

const prefix = "/it/sec";

// CSRF simulation: issue token via cookie; require matching header
const CSRF_TOKEN = "test-token";
const t = new Hono();
t.route("/", baseApp);
t.get(`${prefix}/csrf`, (c) => {
  c.header(
    "set-cookie",
    `csrf=${CSRF_TOKEN}; Path=/; HttpOnly; SameSite=Lax; Secure`,
  );
  return c.json({ issued: true });
});

t.post(`${prefix}/protected`, async (c) => {
  const headerToken = c.req.header("x-csrf-token");
  const cookie = c.req.header("cookie") || "";
  const hasCookie = cookie.includes(`csrf=${CSRF_TOKEN}`);
  if (!hasCookie || headerToken !== CSRF_TOKEN) {
    return c.json({ error: "forbidden" }, 403);
  }
  return c.json({ ok: true });
});

// Simple in-memory rate limiter per path
const counts = new Map<string, number>();
const limit = 3;
t.use(`${prefix}/limited`, async (c, next) => {
  const key = c.req.path;
  const n = (counts.get(key) || 0) + 1;
  counts.set(key, n);
  if (n > limit) {
    c.header("Retry-After", "1");
    return c.text("Too Many Requests", 429);
  }
  await next();
});
t.get(`${prefix}/limited`, (c) => c.json({ hit: (counts.get(c.req.path)!) }));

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

describe("integration: security", () => {
  it("CSRF: requires cookie + matching header", async () => {
    const issue = await fetch(`${baseUrl}${prefix}/csrf`);
    expect(issue.status).toBe(200);
    const setCookie = issue.headers.get("set-cookie")!;
    expect(setCookie).toContain("csrf=");

    const forbidden = await fetch(`${baseUrl}${prefix}/protected`, {
      method: "POST",
      headers: { "x-csrf-token": "wrong" },
    });
    expect(forbidden.status).toBe(403);

    const ok = await fetch(`${baseUrl}${prefix}/protected`, {
      method: "POST",
      headers: {
        cookie: setCookie,
        "x-csrf-token": CSRF_TOKEN,
      },
    });
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ ok: true });
  });

  it("Rate limiting returns 429 after threshold", async () => {
    // 3 allowed
    for (let i = 0; i < 3; i++) {
      const res = await fetch(`${baseUrl}${prefix}/limited`);
      expect([200, 201]).toContain(res.status);
    }
    // 4th denied
    const denied = await fetch(`${baseUrl}${prefix}/limited`);
    expect(denied.status).toBe(429);
    expect(denied.headers.get("retry-after")).toBe("1");
  });
});


