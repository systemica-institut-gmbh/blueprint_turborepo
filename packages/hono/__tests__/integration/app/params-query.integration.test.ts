import { zValidator } from "@hono/zod-validator";
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { Hono } from "hono";
import { z } from "zod";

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

/** Path param route: validates numeric :id using zod validator */
t.get(
  `${prefix}/users/:id`,
  zValidator(
    "param",
    z.object({
      id: z.coerce.number().int().positive(),
    }),
  ),
  (c) => {
    const { id } = c.req.valid("param");
    return c.json({ id });
  },
);

/** Query param route: requires ?q=... using zod validator */
t.get(
  `${prefix}/search`,
  zValidator(
    "query",
    z.object({
      q: z.string().min(1),
    }),
  ),
  (c) => {
    const { q } = c.req.valid("query");
    return c.json({ q });
  },
);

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
