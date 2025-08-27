import app from "@repo/shared/hono/app";
import { mock, describe, it, expect, beforeEach } from "bun:test";
import { registerAuthRoutes } from "../auth";
import { Types } from "mongoose";

// Mock DB models
mock.module("@repo/users/models/user", () => ({
  User: {
    findOne: async ({ email }: { email: string }) => ({
      _id: "user123",
      email,
      firstName: "Jane",
      lastName: "Doe",
    }),
  },
}));

mock.module("../models/resetPassword", () => {
  class ResetPassword {
    _id = new Types.ObjectId("reset123");
    user: string;
    email: string;
    constructor(data: { user: string; email: string }) {
      this.user = data.user;
      this.email = data.email;
    }
    async save() {}
    static async findOneAndDelete() {}
  }
  return { ResetPassword };
});

// Mock email processors
mock.module("@repo/shared/processors/email/createTransporter", () => ({
  createTransporter: () => ({ sendMail: async () => "ok" }),
}));
mock.module(
  "@repo/shared/processors/email/renderEmailTemplateProcessor",
  () => ({
    renderEmailTemplateProcessor: async () => "<html/>",
  })
);
mock.module("@repo/shared/processors/email/sendEmailProcessor", () => ({
  sendEmailProcessor: async () => "msg-id",
}));

describe("forgot-password", () => {
  registerAuthRoutes(app);

  mock.clearAllMocks();

  it("returns 200 for existing user", async () => {
    process.env.LIVE_LINK = "https://example.com/";
    const res = await app.request("/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "example@mail.com" }),
    });
    console.log({ res });

    let body;
    try {
      body = await res.json();
    } catch (err) {
      body = await res.text();
    }

    console.log({ body });

    expect(res.status).toBe(200);
    expect(body).toBeDefined();
  });
});
