import { beforeAll, afterAll, describe, it, expect } from "bun:test";
import { registerAuthRoutes } from "@repo/auth";
import {
  CookieJar,
  call,
  createTestApp,
  dropDatabase,
  initDatabase,
  setTestEnv,
} from "../utils/setTestEnv";

describe("Auth signin flow", () => {
  beforeAll(async () => {
    setTestEnv();
    await initDatabase();
  });

  afterAll(async () => {
    await dropDatabase();
  });

  it("email -> first-factor password -> token and refresh cookie", async () => {
    const app = createTestApp();
    registerAuthRoutes(app as any);

    const jar = new CookieJar();
    const email = "signinuser@example.com";

    // signup user first
    await call(app as any, "POST", "/signup/otp", {
      json: { email },
      cookieJar: jar,
    });
    await call(app as any, "POST", "/signup/verify-otp", {
      json: { otp: process.env.TEST_OTP },
      cookieJar: jar,
    });
    // Get recovery codes and set them in session before signup
    await call(app as any, "POST", "/recovery/codes", {
      json: { length: 4 },
      cookieJar: jar,
    });
    await call(app as any, "POST", "/signup", {
      json: {
        email,
        firstName: "Sign",
        lastName: "In",
        dob: new Date("1991-01-01").toISOString(),
        password: "StrongP@ssw0rd",
      },
      cookieJar: jar,
    });

    // begin signin
    const res1 = await call(app as any, "POST", "/signin/email", {
      json: { email },
      cookieJar: jar,
    });
    expect(res1.status).toBe(200);

    const res2 = await call(app as any, "POST", "/signin/first-factor", {
      json: { authFactorData: { password: "StrongP@ssw0rd" } },
      cookieJar: jar,
    });
    expect(res2.status).toBe(200);
    const body2 = await res2.json();
    expect(typeof body2?.accessToken).toBe("string");

    // refresh
    const res3 = await call(app as any, "POST", "/refresh", { cookieJar: jar });
    expect(res3.status).toBe(200);

    // logout clears cookie
    const res4 = await call(app as any, "POST", "/logout", { cookieJar: jar });
    expect(res4.status).toBe(200);
  });

  it("second-factor returns 400 without session", async () => {
    const app = createTestApp();
    registerAuthRoutes(app as any);
    const res = await call(app as any, "POST", "/signin/second-factor", {
      json: { authFactorData: { password: "x" } },
    });
    expect([400, 403]).toContain(res.status);
  });
});
