import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { Hono } from "hono";
import { app as baseApp } from "../../../src";

/**
 * Integration: headers & content types.
 * Fresh test app mounts the exported app; a scoped cache header middleware
 * is applied to the test prefix only.
 */

const prefix = "/it/h";

// Scoped cache header middleware
const t = new Hono();
t.route("/", baseApp);
t.use(`${prefix}/*`, async (c, next) => {
  c.header("Cache-Control", "public, max-age=60");
  await next();
});

t.get(`${prefix}/json`, (c) => c.json({ hello: "world" }));
t.get(`${prefix}/text`, (c) => c.text("hello"));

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

describe("integration: headers & formatting", () => {
  it("returns application/json for JSON route and sets cache header", async () => {
    const res = await fetch(`${baseUrl}${prefix}/json`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")?.includes("application/json")).toBe(
      true,
    );
    expect(res.headers.get("cache-control")).toBe("public, max-age=60");
    expect(await res.json()).toEqual({ hello: "world" });
  });

  it("returns text/plain for text route and sets cache header", async () => {
    const res = await fetch(`${baseUrl}${prefix}/text`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")?.includes("text/plain")).toBe(true);
    expect(res.headers.get("cache-control")).toBe("public, max-age=60");
    expect(await res.text()).toBe("hello");
  });
});


