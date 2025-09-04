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

describe("Auth Passkey Routes", () => {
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

  it("GET /passkey/signin-options returns 400 with minimal session", async () => {
    const response = await app.request("/passkey/signin-options", {
      method: "GET",
    });
    expect(response.status).toBe(400);
  });

  it("POST /passkey/signin-options returns 404 (method not allowed)", async () => {
    const response = await app.request("/passkey/signin-options", {
      method: "POST",
    });
    expect(response.status).toBe(404);
  });

  it("PUT /passkey/signin-options returns 404 (method not allowed)", async () => {
    const response = await app.request("/passkey/signin-options", {
      method: "PUT",
    });
    expect(response.status).toBe(404);
  });

  it("DELETE /passkey/signin-options returns 404 (method not allowed)", async () => {
    const response = await app.request("/passkey/signin-options", {
      method: "DELETE",
    });
    expect(response.status).toBe(404);
  });

  it("GET /passkey/signin-options returns 200 with prepared session", async () => {
    const app2 = new Hono();

    app2.use("*", async (c: any, next: any) => {
      c.set("session", {
        get: (key: string) => {
          if (key === "email") return "test@example.com";
          if (key === "secrets") return { passkeyChallenge: "challenge-123" };
          return undefined;
        },
        set: (_key: string, _value: any) => {},
        deleteSession: () => {},
      });
      await next();
    });

    registerAuthRoutes(app2);

    const response = await app2.request("/passkey/signin-options", {
      method: "GET",
    });

    expect(response.status).toBe(200);
  });
});
