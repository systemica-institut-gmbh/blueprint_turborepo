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

describe("Auth TOTP routes", () => {
  beforeAll(async () => {
    setTestEnv();
    forceHs256AuthConfig();
    await initDatabase();
  });

  afterAll(async () => {
    await dropDatabase();
  });

  it("setup -> status -> validate -> update -> disable 2FA", async () => {
    const app = createTestApp();
    registerAuthRoutes(app as any);

    const jar = new CookieJar();
    const email = "totpuser@example.com";

    // signup minimal user
    await call(app as any, "POST", "/signup/otp", {
      json: { email },
      cookieJar: jar,
    });
    await call(app as any, "POST", "/signup/verify-otp", {
      json: { otp: process.env.TEST_OTP },
      cookieJar: jar,
    });
    const signupRes = await call(app as any, "POST", "/signup", {
      json: {
        email,
        firstName: "T",
        lastName: "Otp",
        dob: new Date("1992-01-01").toISOString(),
        password: "StrongP@ssw0rd",
      },
      cookieJar: jar,
    });
    const signupBody = await signupRes.json();
    const accessToken = signupBody.accessToken as string;
    const userId = signupBody.user.id as string;

    // get totp status (should be disabled)
    const resStatus1 = await call(app as any, "GET", "/totp/status", {
      headers: { "x-access-token": accessToken },
      cookieJar: jar,
    });
    expect(resStatus1.status).toBe(200);
    const st1 = await resStatus1.json();
    expect(st1.totpEnabled).toBe(false);

    // setup totp
    const resSetup = await call(app as any, "GET", "/totp/setup", {
      json: { userId, email },
      cookieJar: jar,
    });
    expect(resSetup.status).toBe(200);
    const setupBody = await resSetup.json();
    expect(setupBody?.data?.secret).toBeTruthy();

    // validate with TEST_OTP via recovery path
    const resValidate = await call(app as any, "POST", "/totp/validate", {
      json: { id: userId, otp: process.env.TEST_OTP, isRecovery: true },
      cookieJar: jar,
    });
    expect(resValidate.status).toBe(200);

    // update otp using TEST_OTP again (recovery mode accepted in service)
    const resUpdate = await call(app as any, "POST", "/update-otp", {
      json: { id: userId, otp: process.env.TEST_OTP },
      cookieJar: jar,
    });
    expect(resUpdate.status).toBe(200);

    // disable 2FA using recovery
    const resDisable = await call(app as any, "POST", "/disable-2fa", {
      json: { id: userId, otp: process.env.TEST_OTP },
      cookieJar: jar,
    });
    expect(resDisable.status).toBe(200);
  });
});
