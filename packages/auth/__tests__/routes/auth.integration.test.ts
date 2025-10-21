import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
} from "bun:test";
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

import { User } from "@repo/users/models/user";
import { AuthDetail } from "../../src/models/authDetail";
import { Role } from "../../src/models/role";

describe("@repo/auth routes - integration", () => {
  beforeAll(async () => {
    setTestEnv();
    forceHs256AuthConfig();
    await initDatabase();
  });

  afterAll(async () => {
    await dropDatabase();
  });

  beforeEach(async () => {
    // clean collections between tests
    await Promise.all([User.deleteMany({}), AuthDetail.deleteMany({})]);
  });

  it("GET /methods returns methods when session exists", async () => {
    const app = createTestApp();
    registerAuthRoutes(app as any);

    const jar = new CookieJar();

    // First, hit an endpoint that sets session state; in this API /methods uses session only to cycle methods,
    // so we simulate email sign-in to seed session
    const email = "user@example.com";

    // Create role and minimal user/auth to make first-factor succeed later
    const role = await Role.findOne({ roleType: 3 /* USER */ });
    expect(role).toBeTruthy();

    // Initiate email sign-in to set session email and authMethods later
    const res1 = await call(app as any, "POST", "/signin/email", {
      json: { email },
      cookieJar: jar,
    });
    expect(res1.status).toBe(200);

    // Since user doesn't exist yet, server suggests signup
    const body1 = await res1.json();
    expect(body1.nextScreen).toBe("/auth/signup/email");

    // Now trigger OTP initiation for signup
    const res2 = await call(app as any, "POST", "/signup/otp", {
      json: { email },
      cookieJar: jar,
    });
    expect(res2.status).toBe(200);

    // Verify OTP using test OTP
    const res3 = await call(app as any, "POST", "/signup/verify-otp", {
      json: { otp: process.env.TEST_OTP },
      cookieJar: jar,
    });
    expect(res3.status).toBe(200);

    // Complete signup with password path
    const res4 = await call(app as any, "POST", "/signup", {
      json: {
        email,
        firstName: "Test",
        lastName: "User",
        dob: new Date().toISOString(),
        password: "StrongP@ssw0rd",
      },
      cookieJar: jar,
    });
    expect(res4.status).toBe(200);

    // Now call /methods which cycles auth method in session
    const res5 = await call(app as any, "GET", "/methods", { cookieJar: jar });
    expect(res5.status).toBe(200);
  });
});
