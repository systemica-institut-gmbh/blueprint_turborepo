import { beforeAll, afterAll, describe, it, expect, mock } from "bun:test";
import { registerAuthRoutes, ResetPassword } from "@repo/auth";
import {
  CookieJar,
  call,
  createTestApp,
  dropDatabase,
  initDatabase,
  setTestEnv,
} from "../setTestEnv";

// Mock emails package to avoid real SMTP
const sendEmailMock = mock(async () => "message-id-123");
mock.module("@repo/emails", () => ({
  renderEmailTemplateProcessor: async () => ({
    html: "<p>hi</p>",
    text: "hi",
  }),
  sendEmail: sendEmailMock,
}));

const scheduleTaskMock = mock(async () => "job-123");
mock.module("@repo/tasks", () => ({
  TaskUtils: {
    scheduleTask: scheduleTaskMock,
  },
}));

describe("Auth password routes", () => {
  beforeAll(async () => {
    setTestEnv();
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
    registerAuthRoutes(app);

    const jar = new CookieJar();
    const email = "forgot@example.com";

    // create user via signup
    await call(app, "POST", "/signup/otp", {
      json: { email },
      cookieJar: jar,
    });
    await call(app, "POST", "/signup/verify-otp", {
      json: { otp: process.env.TEST_OTP },
      cookieJar: jar,
    });
    // Get recovery codes and set them in session
    await call(app, "POST", "/recovery/codes", {
      json: { length: 4 },
      cookieJar: jar,
    });
    await call(app, "POST", "/signup", {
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
    const forgotRes = await call(app, "POST", "/forgot-password", {
      json: { email },
      cookieJar: jar,
    });
    expect(forgotRes.status).toBe(200);

    // Fetch latest reset record ID directly
    const rec = await ResetPassword.findOne({ email }).sort({ createdAt: -1 });
    expect(rec?._id).toBeTruthy();

    // reset password
    const resetRes = await call(app, "PUT", "/reset-password", {
      json: { id: String(rec?._id), newPassword: "Xtr0ng@Pwd!" },
      cookieJar: jar,
    });
    expect(resetRes.status).toBe(200);
  });
});
