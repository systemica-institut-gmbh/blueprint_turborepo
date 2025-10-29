import { beforeAll, afterAll, describe, it, expect } from "bun:test";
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

describe("Auth recovery routes", () => {
  beforeAll(async () => {
    setTestEnv();
    forceHs256AuthConfig();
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

    // get recovery codes length 4
    const res1 = await call(app as any, "POST", "/recovery/codes", {
      json: { length: 4 },
      cookieJar: jar,
    });
    expect(res1.status).toBe(200);
    const body1 = await res1.json();
    expect(Array.isArray(body1?.recoveryCodes)).toBe(true);
    expect(body1.recoveryCodes.length).toBe(4);

    // perform account recovery with those codes (hyphenated by service)
    const recHyphen = body1.recoveryCodes.join("-");
    const res2 = await call(app as any, "POST", "/recovery", {
      json: { recoveryCodes: recHyphen, length: 4 },
      cookieJar: jar,
    });
    expect(res2.status).toBe(200);
  });
});
