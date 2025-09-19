import { describe, it, expect, beforeAll, afterEach, mock } from 'bun:test';
import { Hono } from "hono";
// We'll dynamically import the concrete route modules after mocks are configured.
let registerEmailApiRoutes: (app: App) => void;
let registerBrandingRoutes: (app: App) => void;

import type { App } from "@repo/shared/hono/app";
import mongoose from "mongoose";

// Create a valid ObjectId for testing
const TEST_USER_ID = new mongoose.Types.ObjectId();

// Type interfaces for API responses
interface HealthResponse {
  success: boolean;
  data: {
    status: string;
    timestamp?: string;
    responseTime?: string;
  } | null;
  error: {
    code: string;
    message: string;
    details?: string | null;
    debug?: {
      stack?: string;
    };
  } | null;
}

interface BrandingResponse {
  status: number;
  message: string;
  branding: {
    userId: string;
    logoUrl?: string;
    primaryColor?: string;
    [key: string]: any;
  } | null;
}

interface SuccessResponse {
  success: boolean;
}

interface SendEmailResponse {
  status: number;
  message: string;
  success: boolean;
  messageId: string;
}

interface ErrorResponse {
  error: string;
}

interface ZodErrorResponse {
  error: {
    name: string;
    issues: Array<{
      path: string[];
      message: string;
      code: string;
    }>;
  };
}

// Mock Redis module
const mockRedisClient = {
  get: mock(() => Promise.resolve(null)),
  set: mock(() => Promise.resolve('OK')),
  del: mock(() => Promise.resolve(1)),
  disconnect: mock(() => Promise.resolve(undefined)),
};

mock.module("@repo/shared/configs/redis", () => ({
  initRedisClient: mock(() => mockRedisClient)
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

// Mock branding service
const mockBranding = {
  getBrandingDocument: mock(() => Promise.resolve({
    status: 200,
    message: "Branding retrieved successfully",
    branding: {
      userId: TEST_USER_ID,
      logoUrl: "http://example.com/logo.png",
      primaryColor: "#007bff"
    }
  })),
  upsertBrandingForUser: mock(() => Promise.resolve({ 
    status: 200,
    message: "Branding updated successfully",
    success: true 
  })),
  deleteBrandingForUser: mock(() => Promise.resolve({ 
    status: 200,
    message: "Branding deleted successfully",
    success: true 
  })),
  getBrandingForUser: mock(() => Promise.resolve({ branding: null }))
};

mock.module("../src/services/branding", () => mockBranding);

// Mock Transport module
const mockTransport = {
  createTransport: mock(() => ({
    verify: mock(() => Promise.resolve())
  })),
  resetTransporter: mock(() => {}),
  verifyTransporter: mock(() => Promise.resolve({ 
    success: true, 
    message: 'SMTP connection verified successfully' 
  }))
};

// Mock the transport module with the correct path
mock.module("../src/processors/createTransporter", () => mockTransport);

// Mock SendMail (must match specifier used in routes/index.ts)
const mockSendMailService = {
  sendMailWithAttachments: mock(() => Promise.resolve({
    status: 200,
    message: "Email sent successfully",
    success: true,
    messageId: "test-message-id-123"
  }))
};

mock.module("../src/services/email", () => mockSendMailService);

// Mock authentication middleware
mock.module("@repo/auth/middlewares", () => ({
  authenticateUser: mock(() => async (c: any, next: any) => {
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
    // Dynamically import route modules AFTER mocks are set up to avoid cycles
    const emailMod = await import("../src/routes/email");
    const brandingMod = await import("../src/routes/branding");
    registerEmailApiRoutes = emailMod.registerEmailRoutes as any;
    registerBrandingRoutes = brandingMod.registerBrandingRoutes as any;

    // Register routes after all mocks are set up
    registerEmailApiRoutes(app);
    registerBrandingRoutes(app);
  });

  afterEach(() => {
    // Clear all mocks between tests
    Object.values(mockRedisClient).forEach(m => m.mockClear());
    Object.values(mockBranding).forEach(m => m.mockClear());
    Object.values(mockTransport).forEach(m => m.mockClear());
    mockSendMailService.sendMailWithAttachments.mockClear();
  });

  describe("SMTP Health Check", () => {
    it("should return 200 OK if transporter verifies", async () => {
      // Set up the mock to resolve successfully
      mockTransport.verifyTransporter.mockResolvedValueOnce({
        success: true,
        message: 'SMTP connection verified successfully'
      });
      
      const res = await app.request("/smtp-health", {
        method: "GET",
        headers: {
          "x-access-token": "test-token"
        }
      });

      expect(res.status).toBe(200);
      const body = await res.json() as { success: boolean; message: string; data?: { timestamp?: string } };
      
      // Check the structure of the response
      expect(body).toMatchObject({
        success: true,
        message: 'SMTP connection verified successfully'
      });
      
      // Verify the response doesn't have a data property
      expect(body).not.toHaveProperty('data');
      
      expect(mockTransport.verifyTransporter).toHaveBeenCalled();
    });

    it("should return 500 if transporter verification fails", async () => {
      // Arrange: make verifyTransporter report failure
      mockTransport.verifyTransporter.mockResolvedValueOnce({
        success: false,
        message: 'SMTP connection failed'
      });

      const res = await app.request("/smtp-health", {
        method: "GET",
        headers: { "x-access-token": "test-token" }
      });

      expect(res.status).toBe(500);
      const body = await res.json() as { success: boolean; message: string };
      expect(body).toMatchObject({ success: false, message: 'SMTP connection failed' });
      expect(mockTransport.verifyTransporter).toHaveBeenCalled();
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
      
      // Verify the status code separately since it's not part of the response body
      expect(res.status).toBe(200);
      expect(mockBranding.getBrandingDocument).toHaveBeenCalledWith(TEST_USER_ID);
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
      const body = await res.json();
      expect(body).toMatchObject({ 
        success: true,
        message: expect.any(String)
      });
      expect(mockBranding.upsertBrandingForUser).toHaveBeenCalledWith(TEST_USER_ID, brandingData);
    });

    it("DELETE /branding should delete user's branding", async () => {
      const res = await app.request("/branding", {
        method: "DELETE",
        headers: {
          "x-access-token": "test-token"
        }
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toMatchObject({ 
        success: true,
        message: expect.any(String)
      });
      expect(mockBranding.deleteBrandingForUser).toHaveBeenCalledWith(TEST_USER_ID);
    });
  });

  describe("Email Sending Routes", () => {
    it("POST /send-with-attachments should send email successfully", async () => {
      const emailData = {
        to: "test@example.com",
        subject: "Test Email",
        html: "<h1>Hello World</h1>"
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
      const body = await res.json() as Omit<SendEmailResponse, 'status'>;
      expect(body).toMatchObject({
        success: true,
        message: "Email sent successfully",
        messageId: "test-message-id-123"
      });
      // ensure no redundant status field in body
      expect((body as any).status).toBeUndefined();
      expect(mockSendMailService.sendMailWithAttachments).toHaveBeenCalled();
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
      const body = await res.json() as { error: { message: string } };
      
      // The error response should contain an error object
      expect(body).toHaveProperty("error");
      expect(typeof body.error).toBe("object");
      expect(body.error).toHaveProperty("message");
      expect(typeof body.error.message).toBe("string");
      
      // Check that the error message mentions the validation failure
      expect(body.error.message).toMatch(/to/i);
    });

    it("should return 401 if no token is provided", async () => {
      const res = await app.request("/smtp-health", {
        method: "GET"
        // No token header
      });

      expect(res.status).toBe(401);
      const body = await res.json() as ErrorResponse;
      expect(body).toHaveProperty("error", "No token provided");
    });
  });
});