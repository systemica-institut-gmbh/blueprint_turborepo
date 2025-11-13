import {
  beforeAll,
  afterAll,
  beforeEach,
  describe,
  it,
  expect,
} from "bun:test";
import { registerAuthRoutes } from "@repo/auth";
import {
  CookieJar,
  call,
  createTestApp,
  dropDatabase,
  initDatabase,
  setTestEnv,
} from "../utils/setTestEnv";
import { Role } from "@repo/auth";

describe("Auth signup flow", () => {
  beforeAll(async () => {
    setTestEnv();
    await initDatabase();
  });

  afterAll(async () => {
    await dropDatabase();
  });

  beforeEach(async () => {
    // ensure roles exist
    const userRole = await Role.findOne({ roleType: 3 });
    expect(userRole).toBeTruthy();
  });

  it("completes signup via password path", async () => {
    const app = createTestApp();
    registerAuthRoutes(app as any);

    const jar = new CookieJar();
    const email = "newuser@example.com";

    // initiate otp
    const res1 = await call(app as any, "POST", "/signup/otp", {
      json: { email },
      cookieJar: jar,
    });
    expect(res1.status).toBe(200);

    // verify otp
    const res2 = await call(app as any, "POST", "/signup/verify-otp", {
      json: { otp: process.env.TEST_OTP },
      cookieJar: jar,
    });
    expect(res2.status).toBe(200);

    // Fetch recovery codes so signup has required session secrets
    const recoveryRes = await call(app as any, "POST", "/recovery/codes", {
      json: { length: 4 },
      cookieJar: jar,
    });
    expect(recoveryRes.status).toBe(200);

    // complete signup
    const res3 = await call(app as any, "POST", "/signup", {
      json: {
        email,
        firstName: "New",
        lastName: "User",
        dob: new Date("1990-01-01").toISOString(),
        password: "StrongP@ssw0rd",
      },
      cookieJar: jar,
    });
    expect(res3.status).toBe(200);
    const payload = await res3.json();
    expect(payload?.user?.email).toBe(email);
    expect(typeof payload?.accessToken).toBe("string");
  });
});
