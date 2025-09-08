import { describe, it, expect } from "bun:test";
import { Hono } from "hono";

import type { App } from "@repo/shared/hono/app";
import { registerEmailRoutes } from "..";

describe("email routes - health", () => {
  it("GET /health should return 200 { status: 'ok' }", async () => {
    const app = new Hono() as unknown as App;
    registerEmailRoutes(app);

    const res = await app.request("/health");

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");

    const body = await res.json();
    expect(body).toEqual({ status: "ok" });
  });
});
