import { beforeAll, afterAll, describe, it, expect, mock } from "bun:test";
import { registerAuthRoutes } from "../../src/routes/auth";
import {
  CookieJar,
  call,
  createTestApp,
  dropDatabase,
  forceHs256AuthConfig,
  initDatabase,
  setTestEnv,
} from "../utils/testUtils";

// Mock simplewebauthn generators to return deterministic options
mock.module("@simplewebauthn/server", () => ({
  generateRegistrationOptions: async () => ({
    challenge: "test-challenge",
    rp: { name: "Test RP", id: "localhost" },
    user: { id: "id", name: "name", displayName: "disp" },
  }),
  generateAuthenticationOptions: async () => ({
    challenge: "test-challenge",
    timeout: 60000,
    rpId: "localhost",
  }),
}));

describe("Auth passkey routes", () => {
  beforeAll(async () => {
    setTestEnv();
    forceHs256AuthConfig();
    await initDatabase();
  });

  afterAll(async () => {
    await dropDatabase();
  });

  it("returns signup and signin options", async () => {
    const app = createTestApp();
    registerAuthRoutes(app as any);

    const jar = new CookieJar();
    const email = "passkey@example.com";

    const res1 = await call(app as any, "POST", "/passkey/signup-options", {
      json: { email, firstName: "P", lastName: "K" },
      cookieJar: jar,
    });
    expect(res1.status).toBe(201);
    const body1 = await res1.json();
    expect(body1?.authOptions?.challenge).toBe("test-challenge");

    const res2 = await call(app as any, "GET", "/passkey/signin-options", {
      cookieJar: jar,
    });
    // Without created user + passkey, service returns 404; for this integration, we only assert it's handled
    expect([200, 404]).toContain(res2.status);
  });
});
