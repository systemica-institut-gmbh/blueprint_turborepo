import { zValidator } from "@hono/zod-validator";
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { Hono } from "hono";
import { z } from "zod";

import { app as baseApp } from "../../../src";

/**
 * Integration: request validation using Zod on a real server.
 * Fresh test app mounts the exported app; validation errors return 400.
 */

const prefix = "/it/validate";

const userSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
});

const t = new Hono();
t.route("/", baseApp);
t.post(
  `${prefix}/users`,
  zValidator("json", userSchema, (result, c) => {
    if (!result.success) {
      return c.json(
        { error: "validation_failed", issues: result.error.issues },
        400,
      );
    }
  }),
  (c) => {
    const parsed = c.req.valid("json");
    return c.json({ ok: true, user: parsed }, 201);
  },
);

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

describe("integration: zod validation", () => {
  it("returns 400 for invalid body with issues", async () => {
    const res = await fetch(`${baseUrl}${prefix}/users`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "", email: "not-an-email" }),
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("validation_failed");
    expect(Array.isArray(body.issues)).toBe(true);
  });

  it("returns 201 for valid body", async () => {
    const res = await fetch(`${baseUrl}${prefix}/users`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Ada", email: "ada@example.com" }),
    });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      ok: true,
      user: { name: "Ada", email: "ada@example.com" },
    });
  });
});
