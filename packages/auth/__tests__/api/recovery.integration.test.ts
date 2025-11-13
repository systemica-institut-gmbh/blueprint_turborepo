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

describe("Auth recovery routes", () => {
  beforeAll(async () => {
    setTestEnv();
    await initDatabase();
  });

  afterAll(async () => {
    await dropDatabase();
  });

  it("get recovery codes -> account recovery", async () => {
    const app = createTestApp();
    registerAuthRoutes(app as any);

    const jar = new CookieJar();
    const email = "recovery@example.com";

    // signup user
    await call(app as any, "POST", "/signup/otp", {
      json: { email },
      cookieJar: jar,
    });
    await call(app as any, "POST", "/signup/verify-otp", {
      json: { otp: process.env.TEST_OTP },
      cookieJar: jar,
    });
    // Get recovery codes and set them in session before signup
    const recoveryCodesRes = await call(app as any, "POST", "/recovery/codes", {
      json: { length: 4 },
      cookieJar: jar,
    });
    expect(recoveryCodesRes.status).toBe(200);
    const recoveryCodesBody = await recoveryCodesRes.json();
    expect(Array.isArray(recoveryCodesBody?.recoveryCodes)).toBe(true);
    expect(recoveryCodesBody.recoveryCodes.length).toBe(4);
    
    // Save the recovery codes for later use in recovery flow
    const signupRecoveryCodes = recoveryCodesBody.recoveryCodes;
    
    await call(app as any, "POST", "/signup", {
      json: {
        email,
        firstName: "R",
        lastName: "C",
        dob: new Date("1995-01-01").toISOString(),
        password: "StrongP@ssw0rd",
      },
      cookieJar: jar,
    });

    // Sign in again to populate session with email and authMethods for recovery
    await call(app as any, "POST", "/signin/email", {
      json: { email },
      cookieJar: jar,
    });

    // perform account recovery with the codes that were stored during signup
    const recHyphen = signupRecoveryCodes.join("-");
    const res2 = await call(app as any, "POST", "/recovery", {
      json: { recoveryCodes: recHyphen, length: 4 },
      cookieJar: jar,
    });
    expect(res2.status).toBe(200);
  });
});
