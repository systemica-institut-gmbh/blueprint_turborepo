import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { Hono } from "hono";
import { app as baseApp, type ServiceResponse } from "../../../src";

/**
 * Integration: ServiceResponse shape contract.
 * Fresh test app mounts the exported app and returns a typed payload.
 */

const prefix = "/it/resp";

const t = new Hono();
t.route("/", baseApp);
t.get(`${prefix}/service`, (c) => {
  const body: ServiceResponse = {
    status: 200,
    message: "ok",
    meta: { pagination: { page: 1, limit: 10 } },
    data: { id: 1 },
  };
  return c.json(body, 200);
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

describe("integration: ServiceResponse", () => {
  it("returns a response matching ServiceResponse shape", async () => {
    const res = await fetch(`${baseUrl}${prefix}/service`);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe(200);
    expect(json.meta?.pagination?.page).toBe(1);
    expect(json.data?.id).toBe(1);
  });
});


