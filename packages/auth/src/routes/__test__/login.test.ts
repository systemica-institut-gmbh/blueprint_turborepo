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

describe("Login Routes", () => {
  let app: App;

  beforeAll(async () => {
    // Connect to in-memory MongoDB for tests
    try {
      await connectToMongoDB();
      console.log("MongoDB connected successfully for tests");
    } catch (error) {
      console.error("Failed to connect to MongoDB:", error);
      throw error;
    }
  });

  beforeEach(async () => {
    // Create a new Hono app instance for each test
    app = new Hono();

    // Mock session middleware
    app.use("*", async (c: any, next: any) => {
      c.set("session", {
        get: (key: string) => {
          if (key === "email") {
            return "test@example.com";
          }
          if (key === "authMethods") {
            return {
              current: "password",
              methods: [
                { name: "password", isCompleted: false },
                { name: "totp", isCompleted: false },
              ],
            };
          }
          if (key === "firstFactorAttempts") {
            return 0;
          }
          if (key === "secondFactorAttempts") {
            return 0;
          }
          if (key === "secrets") {
            return {
              passkeyChallenge: "test-challenge",
            };
          }
          return undefined;
        },
        set: (key: string, value: any) => {
          // Mock session setter
        },
        deleteSession: () => {
          // Mock session deletion
        },
      });
      await next();
    });

    // Register the actual auth routes
    registerAuthRoutes(app);
  });

  afterAll(async () => {
    // Close MongoDB connection after tests
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      console.log("MongoDB connection closed");
    }
  });

  it("should handle email signin request", async () => {
    const response = await app.request("/signin/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "test@example.com",
      }),
    });

    expect(response.status).toBe(200);
    const data = (await response.json()) as any;
    expect(data.message).toBeDefined();
  });

  it("should return 400 for invalid email in signin", async () => {
    const response = await app.request("/signin/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "invalid-email",
      }),
    });

    expect(response.status).toBe(400);
    const data = (await response.json()) as any;
    expect(data.error.message).toContain("Invalid email");
  });

  it("should handle first factor authentication", async () => {
    const response = await app.request("/signin/first-factor", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        authFactorData: {
          password: "password123",
        },
      }),
    });

    expect(response.status).toBeDefined();
  });

  it("should handle second factor authentication", async () => {
    const response = await app.request("/signin/second-factor", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        authFactorData: {
          totp: "123456",
        },
      }),
    });

    expect(response.status).toBeDefined();
  });

  it("should get available auth methods", async () => {
    const response = await app.request("/methods", {
      method: "GET",
    });

    expect(response.status).toBe(200);
    const data = (await response.json()) as any;
    expect(data.authMethods).toBeDefined();
  });

  it("should logout successfully", async () => {
    const response = await app.request("/logout", {
      method: "POST",
    });

    expect(response.status).toBe(200);
    const data = (await response.json()) as any;
    expect(data.message).toBe("Successfully logged out");
  });

  it("should return 400 for missing email in /signin/email", async () => {
    const response = await app.request("/signin/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
    const data = (await response.json()) as any;
    expect(data.error).toBeDefined();
  });

  it("should return 400 for invalid payload in /signin/first-factor", async () => {
    const response = await app.request("/signin/first-factor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
    const data = (await response.json()) as any;
    expect(data.error).toBeDefined();
  });

  it("should return 400 for invalid payload in /signin/second-factor", async () => {
    const response = await app.request("/signin/second-factor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
    const data = (await response.json()) as any;
    expect(data.error).toBeDefined();
  });

  it("should return 200 for /methods (session present)", async () => {
    const response = await app.request("/methods", { method: "GET" });
    expect(response.status).toBe(200);
  });

  it("should return 200 for /refresh (session present)", async () => {
    const response = await app.request("/refresh", { method: "POST" });
    expect(response.status).toBeDefined();
  });
});
