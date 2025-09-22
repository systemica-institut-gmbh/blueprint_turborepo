import { describe, it, expect, mock, beforeEach } from 'bun:test';
import { sendEmailProcessor } from "../src/index";
import type { Transporter } from "nodemailer";

// Mock dependencies
const mockGetConfig = mock(() => ({
  emailFrom: '"Default Sender" <default@example.com>',
  messageIdDomain: 'test.com',
  templateFolderPath: '/templates',
  cssVariables: {},
  headerData: {},
  footerData: {},
  closingData: {},
  htmlToTextOptions: {}
}));

// Mock the configs module
mock.module("../src/configs", () => ({
  getConfig: mockGetConfig
}));

// Mock uuid
mock.module("uuid", () => ({
  v4: () => "mock-uuid",
}));

// Mock html-to-text
mock.module("html-to-text", () => ({
  htmlToText: (html: string) => `text version of ${html}`,
}));

const sendMailMock = mock((options: { 
  to: string | string[]; 
  subject: string; 
  text: string; 
  html?: string;
  headers?: Record<string, string>;
  attachments?: Array<{ filename: string; content: string; contentType: string }>;
}) => {
  // This matches the actual implementation's expected response
  return Promise.resolve({
    messageId: "test-message-id-123",
    accepted: Array.isArray(options.to) ? options.to : [options.to],
    rejected: [],
    envelope: {
      from: "sender@example.com",
      to: Array.isArray(options.to) ? options.to : [options.to]
    },
    response: "250 OK: message sent"
  });
});

const mockTransporter = {
  sendMail: sendMailMock,
  verify: mock(() => Promise.resolve(true)),
} as unknown as Transporter;

describe("sendEmailProcessor", () => {
  beforeEach(() => {
    mock.clearAllMocks();
    // Reset to default config
    mockGetConfig.mockReturnValue({
      emailFrom: '"Test Sender" <test@example.com>',
      messageIdDomain: 'test.com',
      templateFolderPath: '/templates',
      cssVariables: {},
      headerData: {},
      footerData: {},
      closingData: {},
      htmlToTextOptions: {}
    });
  });

  it("should send an email with basic parameters", async () => {
    const result = await sendEmailProcessor(mockTransporter, {
      to: "test@example.com",
      subject: "Test Subject",
      text: "Test email body"
    });

    expect(result).toBe("test-message-id-123");
    expect(sendMailMock).toHaveBeenCalledTimes(1);
    
    const calls = sendMailMock.mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    
    // Safely access the first call's arguments
    const firstCall = calls[0];
    expect(firstCall).toBeDefined();
    
    const callArgs = firstCall?.[0];
    expect(callArgs).toBeDefined();
    
    // Type assertion to let TypeScript know callArgs is defined at this point
    const emailOptions = callArgs!;
    
    // Implementation keeps `to` as provided (string). Envelope contains the resolved array.
    expect(emailOptions.to).toEqual("test@example.com");
    expect((emailOptions as any).envelope?.to).toEqual(["test@example.com"]);
    expect(emailOptions.subject).toBe("Test Subject");
    // Text is carried in alternatives array in the current implementation
    expect(emailOptions.text).toBeUndefined();
    const alts = ((emailOptions as any).alternatives || []) as any[];
    const textAlt = alts.find(a => String(a.contentType).startsWith("text/plain"));
    expect(textAlt).toBeDefined();
    expect(String(textAlt.content)).toContain("Test email body");
  });

  it("should include HTML content when provided (via alternatives)", async () => {
    await sendEmailProcessor(mockTransporter, {
      to: "test@example.com",
      subject: "Test HTML",
      html: "<p>Test HTML content</p>"
    });

    const calls = sendMailMock.mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    const firstCall = calls[0];
    expect(firstCall).toBeDefined();
    
    const callArgs = firstCall?.[0];
    expect(callArgs).toBeDefined();
    
    // Type assertion to let TypeScript know callArgs is defined at this point
    const emailOptions = callArgs!;
    
    // In current implementation, html/text are added to `alternatives`, not top-level fields
    expect(emailOptions.html).toBeUndefined();
    expect(emailOptions.text).toBeUndefined();
    const alternatives = ((emailOptions as any).alternatives || []) as any[];
    const hasText = alternatives.some(a => String(a.contentType).startsWith("text/plain"));
    const hasHtml = alternatives.some(a => String(a.contentType).startsWith("text/html"));
    expect(hasText).toBe(true);
    expect(hasHtml).toBe(true);
  });

  it("should handle attachments", async () => {
    const attachment = {
      filename: "test.txt",
      content: "test content",
      contentType: "text/plain"
    };

    await sendEmailProcessor(mockTransporter, {
      to: "test@example.com",
      subject: "Test with attachment",
      text: "See attachment",
      attachments: [attachment]
    });

    const calls = sendMailMock.mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    const firstCall = calls[0];
    expect(firstCall).toBeDefined();
    
    const callArgs = firstCall?.[0];
    expect(callArgs).toBeDefined();
    
    // Type assertion to let TypeScript know callArgs is defined at this point
    const emailOptions = callArgs! as import("nodemailer").SendMailOptions;
    
    expect(emailOptions.attachments).toHaveLength(1);
    expect(emailOptions.attachments?.[0]).toMatchObject({
      filename: "test.txt",
      contentType: "text/plain"
    });
  });

  it("should include custom headers", async () => {
    await sendEmailProcessor(mockTransporter, {
      to: "test@example.com",
      subject: "Test Headers",
      text: "Testing headers",
      headers: {
        "X-Custom-Header": "Test Value"
      }
    });

    const calls = sendMailMock.mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    const firstCall = calls[0];
    expect(firstCall).toBeDefined();
    
    const callArgs = firstCall?.[0];
    expect(callArgs).toBeDefined();
    
    // Type assertion to let TypeScript know callArgs is defined at this point
    const emailOptions = callArgs!;
    
    expect(emailOptions.headers).toHaveProperty("X-Custom-Header", "Test Value");
  });

  it("should sanitize header values to prevent injection", async () => {
    await sendEmailProcessor(mockTransporter, {
      to: "test@example.com",
      subject: "Test Headers",
      text: "Body",
      headers: {
        "X-Injection": "bad\r\nInjected: yes\u0000"
      }
    });

    const firstCall = sendMailMock.mock.calls[0];
    const emailOptions = firstCall?.[0] as any;
    expect(emailOptions.headers).toBeDefined();
    expect(emailOptions.headers["X-Injection"]).toBe("badInjected: yes");
  });

  it("should add ICS as alternative and attachment when provided", async () => {
    await sendEmailProcessor(mockTransporter, {
      to: "test@example.com",
      subject: "Calendar",
      html: "<p>Meet</p>",
      ics: "BEGIN:VCALENDAR...END:VCALENDAR"
    });

    const firstCall = sendMailMock.mock.calls[0];
    const emailOptions = firstCall?.[0] as any;
    // alternatives includes calendar part
    const alternatives = emailOptions.alternatives || [];
    const hasCalendarAlt = alternatives.some((a: any) => String(a.contentType).toLowerCase().includes("text/calendar"));
    expect(hasCalendarAlt).toBe(true);
    // attachments include .ics file
    const attachments = emailOptions.attachments || [];
    const hasIcs = attachments.some((a: any) => String(a.contentType || "").includes("application/ics"));
    expect(hasIcs).toBe(true);
  });

  it("should verify transporter if SMTP_VERIFY_ON_SEND is true", async () => {
    process.env.SMTP_VERIFY_ON_SEND = "true";
    sendMailMock.mockResolvedValueOnce({
      messageId: "<mock-uuid@test.com>",
      accepted: ["test@example.com"],
      rejected: [],
      envelope: {
        from: "sender@example.com",
        to: ["test@example.com"]
      },
      response: "250 OK: Message accepted for delivery"
    });

    await sendEmailProcessor(mockTransporter, {
      to: "test@example.com",
      subject: "Test Verify",
      text: "Testing verify"
    });

    expect(mockTransporter.verify).toHaveBeenCalledTimes(1);
    delete process.env.SMTP_VERIFY_ON_SEND;
  });
});