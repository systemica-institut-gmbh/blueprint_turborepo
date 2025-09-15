import { describe, it, expect, vi, beforeAll, afterEach } from "vitest";
import { Hono } from "hono";
import { registerEmailRoutes } from "..";
import type { App } from "@repo/shared/hono/app";
import mongoose from "mongoose";

// Create a valid ObjectId for testing
const TEST_USER_ID = new mongoose.Types.ObjectId();

// Type interfaces for API responses
interface HealthResponse {
  ok: boolean;
  error?: string;
}

interface BrandingResponse {
  branding: {
    logoUrl?: string;
    primaryColor?: string;
    [key: string]: any;
  } | null;
}

interface SuccessResponse {
  success: boolean;
}

interface SendEmailResponse {
  messageId: string;
}

interface ErrorResponse {
  error: string;
}

// Mock Redis module
vi.mock("@repo/shared/configs/redis", () => ({
  initRedisClient: vi.fn().mockResolvedValue({
    get: vi.fn().mockResolvedValue(null),
    set: vi.fn().mockResolvedValue('OK'),
    del: vi.fn().mockResolvedValue(1),
    disconnect: vi.fn().mockResolvedValue(undefined),
  }),
}));

// Mock environment variables
process.env = {
  ...process.env,
  SMTP_DEBUG: "false",
  SMTP_HOST: "smtp.example.com",
  SMTP_PORT: "587",
  SMTP_USER: "user@example.com",
  SMTP_PASSWORD: "password",
  SMTP_FROM: "from@example.com"
};

// Create a new Hono instance
const app = new Hono() as unknown as App;
// References to mocked modules (assigned in beforeAll)
let Branding: any;
let Transport: any;
let SendMailService: any;

// Hoist-safe module mocks (do not reference top-level variables inside factories)
vi.mock("../../services/branding", () => ({
  getBrandingDocument: vi.fn(),
  upsertBrandingForUser: vi.fn(),
  deleteBrandingForUser: vi.fn(),
}));

// Mock the Transport module
vi.mock("../../processors/createTransporter", () => ({
  createTransport: vi.fn(),
  verifyTransporter: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../../services/sendMailService", () => ({
  sendMailWithAttachments: vi.fn(),
}));

// Mock authentication middleware
vi.mock("@repo/auth/middlewares", () => ({
  authenticateUser: vi.fn().mockImplementation(() => async (c: any, next: any) => {
    const token = c.req.header('x-access-token');
    if (!token) {
      return new Response(JSON.stringify({ error: 'No token provided' }), { 
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    c.set("user", { userId: TEST_USER_ID });
    await next();
  })
}));

describe("Email API Routes", () => {
  beforeAll(async () => {
    // Import mocked modules and configure default implementations
    Branding = await import("../../services/branding");
    Transport = await import("../../processors/createTransporter");
    SendMailService = await import("../../services/sendMailService");

    // Setup default mocks
    Branding.getBrandingDocument.mockResolvedValue({
      userId: TEST_USER_ID,
      logoUrl: "http://example.com/logo.png",
      primaryColor: "#007bff"
    });
    Branding.upsertBrandingForUser.mockResolvedValue({ success: true });
    Branding.deleteBrandingForUser.mockResolvedValue({ success: true });
    SendMailService.sendMailWithAttachments.mockResolvedValue("test-message-id-123");

    // Register routes after all mocks are set up
    registerEmailRoutes(app);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("SMTP Health Check", () => {
    it("should return 200 OK if transporter verifies", async () => {
      // Set up the mock to resolve successfully
      vi.mocked(Transport.verifyTransporter).mockImplementationOnce(() => Promise.resolve());
      
      const res = await app.request("/smtp-health", {
        method: "GET",
        headers: {
          "x-access-token": "test-token"
        }
      });

      expect(res.status).toBe(200);
      const body = await res.json() as HealthResponse;
      expect(body).toEqual({ ok: true });
      expect(Transport.verifyTransporter).toHaveBeenCalled();
    });

    it("should return 503 if transporter verification fails", async () => {
      // Set up the mock to reject
      vi.mocked(Transport.verifyTransporter).mockImplementationOnce(() => Promise.reject(new Error("SMTP connection failed")));
      
      const res = await app.request("/smtp-health", {
        method: "GET",
        headers: {
          "x-access-token": "test-token"
        }
      });

      expect(res.status).toBe(503);
      const body = await res.json() as HealthResponse;
      expect(body).toHaveProperty("ok", false);
      expect(body).toHaveProperty("error");
      expect(Transport.verifyTransporter).toHaveBeenCalled();
    });
  });

  describe("Branding Routes", () => {
    it("GET /branding should return user's branding", async () => {
      const res = await app.request("/branding", {
        method: "GET",
        headers: {
          "x-access-token": "test-token"
        }
      });

      expect(res.status).toBe(200);
      const body = await res.json() as BrandingResponse;
      expect(body).toHaveProperty("branding");
      expect(body.branding).toMatchObject({
        logoUrl: "http://example.com/logo.png",
        primaryColor: "#007bff"
      });
      expect(Branding.getBrandingDocument).toHaveBeenCalledWith(TEST_USER_ID);
    });

    it("PUT /branding should update user's branding", async () => {
      const brandingData = {
        logoSrc: "http://example.com/new-logo.png",
        senderFooterName: "Test Company"
      };

      const res = await app.request("/branding", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-access-token": "test-token"
        },
        body: JSON.stringify(brandingData)
      });

      expect(res.status).toBe(200);
      const body = await res.json() as SuccessResponse;
      expect(body).toEqual({ success: true });
      expect(Branding.upsertBrandingForUser).toHaveBeenCalledWith(TEST_USER_ID, brandingData);
    });

    it("DELETE /branding should delete user's branding", async () => {
      const res = await app.request("/branding", {
        method: "DELETE",
        headers: {
          "x-access-token": "test-token"
        }
      });

      expect(res.status).toBe(200);
      const body = await res.json() as SuccessResponse;
      expect(body).toEqual({ success: true });
      expect(Branding.deleteBrandingForUser).toHaveBeenCalledWith(TEST_USER_ID);
    });
  });

  describe("Email Sending Routes", () => {
    it("POST /send-with-attachments should send email successfully", async () => {
      const emailData = {
        to: "test@example.com",
        subject: "Test Email",
        html: "<h1>Hello World</h1>",
        text: "Hello World"
      };

      const res = await app.request("/send-with-attachments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-access-token": "test-token"
        },
        body: JSON.stringify(emailData)
      });

      expect(res.status).toBe(200);
      const body = <SendEmailResponse>await res.json();
      expect(body).toEqual({ messageId: "test-message-id-123" });
      expect(SendMailService.sendMailWithAttachments).toHaveBeenCalledWith({
        userId: TEST_USER_ID,
        body: emailData,
        senderName: undefined
      });
    });

    it("POST /send-with-attachments should send email with template", async () => {
      const emailData = {
        to: "test@example.com",
        subject: "Test Template Email",
        template: {
          contentFileName: "welcome.html",
          baseData: { companyName: "Test Company" },
          contentData: { userName: "John Doe" }
        }
      };

      const res = await app.request("/send-with-attachments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-access-token": "test-token"
        },
        body: JSON.stringify(emailData)
      });

      expect(res.status).toBe(200);
      const body = <SendEmailResponse>await res.json();
      expect(body).toEqual({ messageId: "test-message-id-123" });
      expect(SendMailService.sendMailWithAttachments).toHaveBeenCalledWith({
        userId: TEST_USER_ID,
        body: emailData,
        senderName: undefined
      });
    });

    it("POST /send-with-attachments should handle unreachable attachment URLs", async () => {
      SendMailService.sendMailWithAttachments.mockRejectedValueOnce(
        new Error("Unreachable attachment URL: http://invalid.url/file.pdf")
      );

      const emailData = {
        to: "test@example.com",
        subject: "Test Email with Attachment",
        html: "<h1>Hello with attachment</h1>",
        attachments: [
          {
            filename: "test.pdf",
            path: "http://invalid.url/file.pdf"
          }
        ]
      };

      const res = await app.request("/send-with-attachments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-access-token": "test-token"
        },
        body: JSON.stringify(emailData)
      });

      expect(res.status).toBe(400);
      const body = <ErrorResponse>await res.json();
      expect(body).toHaveProperty("error");
      expect(body.error).toContain("Unreachable attachment URL");
    });

    it("POST /send-with-attachments should require authentication", async () => {
      const emailData = {
        to: "test@example.com",
        subject: "Test Email",
        html: "<h1>Hello World</h1>"
      };

      const res = await app.request("/send-with-attachments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
          // No x-access-token header
        },
        body: JSON.stringify(emailData)
      });

      expect(res.status).toBe(401);
      const body = <ErrorResponse>await res.json();
      expect(body).toHaveProperty("error", "No token provided");
    });

    it("POST /send-with-attachments should validate required fields", async () => {
      const invalidEmailData = {
        // Missing required 'to' field
        subject: "Test Email",
        html: "<h1>Hello World</h1>"
      };

      const res = await app.request("/send-with-attachments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-access-token": "test-token"
        },
        body: JSON.stringify(invalidEmailData)
      });

      expect(res.status).toBe(400);
    });
  });
});