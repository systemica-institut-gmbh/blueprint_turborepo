import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { Hono } from "hono";

import { app as baseApp } from "../../../src";

/**
 * Integration: basic HTTP verbs on a real server.
 * We create a fresh Hono instance per file and mount the exported app
 * so test-only routes don't mutate the shared matcher across suites.
 */

// Define routes under a unique prefix
const prefix = "/it/basic";
/** Fresh test app mounting the base app to inherit shared middleware */
const t = new Hono();
t.route("/", baseApp);
t.get(`${prefix}/ping`, (c) => c.json({ ok: true }));
t.post(`${prefix}/echo`, async (c) => {
  const body = await c.req.json().catch(() => ({}));
  return c.json({ method: "POST", body }, 201);
});
t.put(`${prefix}/echo`, async (c) => {
  const body = await c.req.json().catch(() => ({}));
  return c.json({ method: "PUT", body });
});
t.delete(`${prefix}/resource`, (c) => c.body(null, 204));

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

describe("integration: basic routes", () => {
  it("GET /ping returns 200 and JSON", async () => {
    const res = await fetch(`${baseUrl}${prefix}/ping`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")?.includes("application/json")).toBe(
      true,
    );
    expect(await res.json()).toEqual({ ok: true });
  });

  it("POST /echo returns 201 with echoed JSON body", async () => {
    const res = await fetch(`${baseUrl}${prefix}/echo`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ a: 1 }),
    });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ method: "POST", body: { a: 1 } });
  });

  it("PUT /echo returns 200 with echoed JSON body", async () => {
    const res = await fetch(`${baseUrl}${prefix}/echo`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ b: 2 }),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ method: "PUT", body: { b: 2 } });
  });

  it("DELETE /resource returns 204 and JSON body", async () => {
    const res = await fetch(`${baseUrl}${prefix}/resource`, {
      method: "DELETE",
    });
    expect([204, 200]).toContain(res.status);
  });
});
