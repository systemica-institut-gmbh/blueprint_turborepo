import app from "@repo/shared/hono/app";
import { mock, describe, it, expect, beforeEach, afterEach } from "bun:test";
import { registerAuthRoutes } from "../auth";
import { Types } from "mongoose";

// Create trackable mock functions
const mockUserFindOne = mock(async ({ email }: { email: string }) => ({
  _id: new Types.ObjectId("507f1f77bcf86cd799439011"),
  email,
  firstName: "Jane",
  lastName: "Doe",
}));

const mockResetPasswordSave = mock(async function (this: any) {
  return this;
});

const mockResetPasswordFindOneAndDelete = mock(async () => null);

const mockCreateTransporter = mock(() => ({
  sendMail: mock(async () => ({ messageId: "test-message-id" })),
}));

const mockRenderEmailTemplate = mock(async () => "<html>Reset Password</html>");

const mockSendEmail = mock(async () => "msg-id-12345");

beforeEach(async () => {
  // Clear mock call history for each mock individually
  mockUserFindOne.mockClear();
  mockResetPasswordSave.mockClear();
  mockResetPasswordFindOneAndDelete.mockClear();
  mockCreateTransporter.mockClear();
  mockRenderEmailTemplate.mockClear();
  mockSendEmail.mockClear();

  // Mock DB models
  mock.module("@repo/users/models/user", () => ({
    User: {
      findOne: mockUserFindOne,
    },
  }));

  mock.module("../models/resetPassword", () => ({
    ResetPassword: class ResetPassword {
      _id = new Types.ObjectId("reset123");
      user: string;
      email: string;
      constructor(data: { user: Types.ObjectId; email: string }) {
        this.user = data.user.toString();
        this.email = data.email;
      }
      save = mockResetPasswordSave;
      static findOneAndDelete = mockResetPasswordFindOneAndDelete;
    },
  }));

  // Mock email processors
  mock.module("@repo/shared/processors/email/createTransporter", () => ({
    createTransporter: mockCreateTransporter,
  }));
  mock.module(
    "@repo/shared/processors/email/renderEmailTemplateProcessor",
    () => ({
      renderEmailTemplateProcessor: mockRenderEmailTemplate,
    })
  );
  mock.module("@repo/shared/processors/email/sendEmailProcessor", () => ({
    sendEmailProcessor: mockSendEmail,
  }));
});

afterEach(async () => {
  // Clear individual mocks
  mockUserFindOne.mockClear();
  mockResetPasswordSave.mockClear();
  mockResetPasswordFindOneAndDelete.mockClear();
  mockCreateTransporter.mockClear();
  mockRenderEmailTemplate.mockClear();
  mockSendEmail.mockClear();
});

describe("forgot-password", () => {
  registerAuthRoutes(app);

  it("validates mocking setup and basic route", async () => {
    // Test that our mocks are properly set up
    expect(mockUserFindOne).toBeDefined();
    expect(mockResetPasswordSave).toBeDefined();
    expect(mockSendEmail).toBeDefined();

    // Test basic route validation (this should work without database)
    const res = await app.request("/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "invalid-email" }), // Invalid email to test validation
    });

    // Should return 400 for invalid email format (validation error)
    expect(res.status).toBe(400);

    // Verify no mocks were called for invalid input
    expect(mockUserFindOne).toHaveBeenCalledTimes(0);
    expect(mockResetPasswordSave).toHaveBeenCalledTimes(0);
    expect(mockSendEmail).toHaveBeenCalledTimes(0);
  });

  it("returns 400 for non-existing user", async () => {
    // Override mock for this test only
    mockUserFindOne.mockImplementationOnce(async () => null as any);

    const res = await app.request("/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "nonexistent@mail.com" }),
    });

    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body).toEqual({
      message: "Invalid email or password",
    });

    // Verify User.findOne was called but save/email were not
    expect(mockUserFindOne).toHaveBeenCalledTimes(1);
    expect(mockResetPasswordSave).toHaveBeenCalledTimes(0);
    expect(mockSendEmail).toHaveBeenCalledTimes(0);
  });
});
