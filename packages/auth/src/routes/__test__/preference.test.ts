// Set environment variables for test BEFORE any imports
process.env.NODE_ENV = "test";
process.env.FRONTEND_BASE_URL = "http://localhost:3000";
process.env.RPID = "localhost";
process.env.JWT_SECRET = "test-jwt-secret-key-for-testing-only";

// Set EdDSA JWT keys for testing
process.env.PRIVATE_JWK = JSON.stringify({
  kty: "OKP",
  crv: "Ed25519",
  d: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  x: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
});
process.env.PUBLIC_JWK = JSON.stringify({
  kty: "OKP",
  crv: "Ed25519",
  x: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
});

import {
  describe,
  it,
  expect,
  beforeEach,
  beforeAll,
  afterAll,
} from "bun:test";
import { Hono } from "hono";
import type { App } from "@repo/shared/hono/app";
import { registerAuthRoutes } from "..";
import { connectToMongoDB } from "@repo/shared/configs/mongodb";
import mongoose from "mongoose";

describe("Auth Preference Routes", () => {
  let app: App;

  beforeAll(async () => {
    await connectToMongoDB();
  });

  beforeEach(async () => {
    app = new Hono();

    app.use("*", async (c: any, next: any) => {
      c.set("session", {
        get: (_key: string) => undefined,
        set: (_key: string, _value: any) => {},
        deleteSession: () => {},
      });
      await next();
    });

    registerAuthRoutes(app);
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  it("POST /preference returns 401 without auth", async () => {
    const response = await app.request("/preference", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    expect(response.status).toBe(401);
  });

  it("GET /preference returns 404 (method not allowed)", async () => {
    const response = await app.request("/preference", { method: "GET" });
    expect(response.status).toBe(404);
  });

  it("PUT /preference returns 404 (method not allowed)", async () => {
    const response = await app.request("/preference", { method: "PUT" });
    expect(response.status).toBe(404);
  });

  it("DELETE /preference returns 404 (method not allowed)", async () => {
    const response = await app.request("/preference", { method: "DELETE" });
    expect(response.status).toBe(404);
  });
});
