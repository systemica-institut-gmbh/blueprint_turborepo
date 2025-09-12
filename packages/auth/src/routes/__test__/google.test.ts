// Set environment variables for test BEFORE any imports
process.env.NODE_ENV = "test";
process.env.FRONTEND_BASE_URL = "http://localhost:3000";
process.env.RPID = "localhost";
process.env.JWT_SECRET = "test-jwt-secret-key-for-testing-only";
process.env.GOOGLE_CLIENT_ID =
  process.env.GOOGLE_CLIENT_ID || "test-google-client-id";
process.env.GOOGLE_CLIENT_SECRET =
  process.env.GOOGLE_CLIENT_SECRET || "test-google-client-secret";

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

describe("Auth Google Routes", () => {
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

  it("GET /google/redirect returns 200 when no query provided", async () => {
    const response = await app.request("/google/redirect", { method: "GET" });
    expect(response.status).toBe(200);
  });

  it("POST /google/redirect returns 404 (method not allowed)", async () => {
    const response = await app.request("/google/redirect", { method: "POST" });
    expect(response.status).toBe(404);
  });

  it("PUT /google/redirect returns 404 (method not allowed)", async () => {
    const response = await app.request("/google/redirect", { method: "PUT" });
    expect(response.status).toBe(404);
  });

  it("DELETE /google/redirect returns 404 (method not allowed)", async () => {
    const response = await app.request("/google/redirect", {
      method: "DELETE",
    });
    expect(response.status).toBe(404);
  });
});
