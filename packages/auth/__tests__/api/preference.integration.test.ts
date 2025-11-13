import { beforeAll, afterAll, describe, it, expect } from "bun:test";
import { registerAuthRoutes } from "@repo/auth";
import {
  CookieJar,
  call,
  createTestApp,
  dropDatabase,
  forceHs256AuthConfig,
  initDatabase,
  setTestEnv,
} from "../utils/setTestEnv";

describe("Auth preference route", () => {
  beforeAll(async () => {
    setTestEnv();
    forceHs256AuthConfig();
    await initDatabase();
  });

  afterAll(async () => {
    await dropDatabase();
  });

  it("updates auth preference for logged in user", async () => {
    const app = createTestApp();
    registerAuthRoutes(app as any);

    const jar = new CookieJar();
    const email = "prefuser@example.com";

    await call(app as any, "POST", "/signup/otp", {
      json: { email },
      cookieJar: jar,
    });
    await call(app as any, "POST", "/signup/verify-otp", {
      json: { otp: process.env.TEST_OTP },
      cookieJar: jar,
    });
    // Fetch recovery codes so signup has required session secrets
    const recoveryRes = await call(app as any, "POST", "/recovery/codes", {
      json: { length: 4 },
      cookieJar: jar,
    });
    expect(recoveryRes.status).toBe(200);
    const resSignup = await call(app as any, "POST", "/signup", {
      json: {
        email,
        firstName: "Pref",
        lastName: "User",
        dob: new Date("1993-01-01").toISOString(),
        password: "StrongP@ssw0rd",
      },
      cookieJar: jar,
    });
    const { accessToken, user } = await resSignup.json();

    const res = await call(app as any, "POST", "/preference", {
      json: {
        userId: user.id,
        authOrder: ["password", "totp", "passkeys"],
      },
      headers: { "x-access-token": accessToken },
      cookieJar: jar,
    });
    
    expect(res.status).toBe(200);
  });
});
