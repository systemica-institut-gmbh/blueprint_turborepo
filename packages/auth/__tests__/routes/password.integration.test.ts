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

// Mock emails package to avoid real SMTP
const sendEmailMock = mock(async () => "message-id-123");
mock.module("@repo/emails", () => ({
  renderEmailTemplateProcessor: async (_name: string, _params: any) => ({
    html: "<p>hi</p>",
    text: "hi",
  }),
  sendEmail: sendEmailMock,
}));

describe("Auth password routes", () => {
  beforeAll(async () => {
    setTestEnv();
    forceHs256AuthConfig();
    // emails config env placeholders (not used due to mocks)
    process.env.SMTP_HOST = "smtp.test";
    process.env.SMTP_PORT = "465";
    process.env.SMTP_USER = "user";
    process.env.SMTP_PASSWORD = "pass";
    await initDatabase();
  });

  afterAll(async () => {
    await dropDatabase();
  });

  it("forgot -> reset password flow", async () => {
    const app = createTestApp();
    registerAuthRoutes(app as any);

    const jar = new CookieJar();
    const email = "forgot@example.com";

    // create user via signup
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
        firstName: "F",
        lastName: "Pwd",
        dob: new Date("1994-01-01").toISOString(),
        password: "StrongP@ssw0rd",
      },
      cookieJar: jar,
    });

    // forgot password → sends email
    const forgotRes = await call(app as any, "POST", "/forgot-password", {
      json: { email },
      cookieJar: jar,
    });
    expect(forgotRes.status).toBe(200);

    // Fetch latest reset record ID directly
    const Search = await import("../../src/models/resetPassword");
    const ResetPassword = Search.ResetPassword;
    const rec = await ResetPassword.findOne({ email }).sort({ createdAt: -1 });
    expect(rec?._id).toBeTruthy();

    // reset password
    const resetRes = await call(app as any, "PUT", "/reset-password", {
      json: { id: String(rec?._id), newPassword: "Xtr0ng@Pwd!" },
      cookieJar: jar,
    });
    expect(resetRes.status).toBe(200);
  });
});
