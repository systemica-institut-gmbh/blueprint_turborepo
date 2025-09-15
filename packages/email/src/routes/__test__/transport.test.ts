import { describe, it, expect, vi, beforeEach } from "vitest";
import nodemailer from "nodemailer";
import * as configModule from "../../configs";

vi.mock("nodemailer", () => ({
  default: {
    createTransport: vi.fn(() => ({
      use: vi.fn(),
      verify: vi.fn().mockResolvedValue(true),
    })),
  },
}));

// Mock the config module
vi.mock("../../configs", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual as object,
    getConfig: vi.fn(),
    setCustomBranding: vi.fn(),
    clearCustomBranding: vi.fn(),
  };
});

const mockCreateTransport = vi.mocked(nodemailer.createTransport);

// Get the mocked functions
const mockGetConfig = vi.mocked(configModule.getConfig);
const mockSetCustomBranding = vi.mocked(configModule.setCustomBranding);
const mockClearCustomBranding = vi.mocked(configModule.clearCustomBranding);

describe("createTransport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset the singleton transporter instance for each test
    vi.resetModules();
    
    // Setup default mock implementation
    mockGetConfig.mockReturnValue({
      emailHost: "smtp.example.com",
      emailPort: 587,
      emailUser: "user",
      emailPassword: "password",
      emailFrom: "from@example.com",
      secure: false,
    });
  });

  it("should create a transporter with correct options", async () => {
    const { createTransport } = await import("../../processors/createTransporter");
    
    createTransport();

    expect(mockCreateTransport).toHaveBeenCalledOnce();
    expect(mockCreateTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "smtp.example.com",
        port: 587,
        secure: false,
        auth: expect.objectContaining({
          user: "user",
          pass: "password",
        }),
      }),
      expect.objectContaining({
        from: "from@example.com"
      })
    );
    expect(mockClearCustomBranding).toHaveBeenCalled();
  });

  it("should throw an error if config is missing", async () => {
    const { createTransport } = await import("../../processors/createTransporter");
    mockGetConfig.mockReturnValue({});

    expect(() => createTransport()).toThrow(
      "Email configuration is not properly set. Please check your email configuration."
    );
  });

  it("should throw an error for invalid from email", async () => {
    const { createTransport } = await import("../../processors/createTransporter");
    mockGetConfig.mockReturnValue({
      emailHost: "smtp.example.com",
      emailPort: 587,
      emailUser: "user",
      emailPassword: "password",
      emailFrom: "invalid-email",
    });

    expect(() => createTransport()).toThrow(
      "Invalid from email address in configuration."
    );
  });

  it("should apply branding overrides", async () => {
    const { createTransport } = await import("../../processors/createTransporter");
    
    const branding = { logoSrc: "http://new-logo.com/img.png" };
    createTransport(branding);

    expect(mockSetCustomBranding).toHaveBeenCalledWith(branding);
  });
});