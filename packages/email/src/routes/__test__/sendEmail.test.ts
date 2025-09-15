import { describe, it, expect, vi, beforeEach } from "vitest";
import type { MockedFunction } from "vitest";
import { sendEmailWithTransport } from "../../processors/sendEmail";
import type { Transporter } from "nodemailer";
import { getConfig } from "../../configs";

// Mock dependencies
vi.mock("../../configs", () => ({
  getConfig: vi.fn().mockReturnValue({
    emailFrom: '"Default Sender" <default@example.com>',
    messageIdDomain: 'test.com',
    templateFolderPath: '/templates',
    cssVariables: {},
    headerData: {},
    footerData: {},
    closingData: {},
    htmlToTextOptions: {}
  }),
}));

// Cast the mocked function to the correct type
const mockGetConfig = getConfig as MockedFunction<typeof getConfig>;

vi.mock("uuid", () => ({
  v4: () => "mock-uuid",
}));

vi.mock("html-to-text", () => ({
  htmlToText: (html: string) => `text version of ${html}`,
}));

const mockTransporter: Partial<Transporter> = {
  sendMail: vi.fn(),
  verify: vi.fn(),
};

// Treat transporter methods as Vitest mocks for typed `.mock*` helpers
const sendMailMock = mockTransporter.sendMail as unknown as ReturnType<typeof vi.fn>;
const verifyMock = mockTransporter.verify as unknown as ReturnType<typeof vi.fn>;

describe("sendEmailWithTransport", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset to default config
    mockGetConfig.mockReturnValue({
      emailFrom: '"Default Sender" <default@example.com>',
      messageIdDomain: 'test.com',
      templateFolderPath: '/templates',
      cssVariables: {},
      headerData: {},
      footerData: {},
      closingData: {},
      htmlToTextOptions: {}
    });
  });

  it("should send an email successfully", async () => {
    sendMailMock.mockResolvedValue({
      messageId: "<mock-uuid@test.com>",
      accepted: ["test@example.com"],
      rejected: [],
    });

    const params = {
      to: "test@example.com",
      subject: "Test Subject",
      html: "<p>Hello World</p>",
    };

    const messageId = await sendEmailWithTransport(
      mockTransporter as Transporter,
      params
    );

    expect(messageId).toBe("<mock-uuid@test.com>");
    expect(sendMailMock).toHaveBeenCalledOnce();
    const mailOptions = sendMailMock.mock.calls[0]![0];

    expect(mailOptions.from).toBe('"Default Sender" <default@example.com>');
    expect(mailOptions.to).toEqual(["test@example.com"]);
    expect(mailOptions.subject).toBe("Test Subject");
    expect(mailOptions.html).toBe("<p>Hello World</p>");
    expect(mailOptions.text).toBe("text version of <p>Hello World</p>");
    expect(mailOptions.headers["Message-ID"]).toBe("<mock-uuid@test.com>");
  });

  it("should use senderName from params when provided", async () => {
    sendMailMock.mockResolvedValue({
      messageId: "<mock-uuid@test.com>",
      accepted: ["test@example.com"],
    });

    const params = {
      to: "test@example.com",
      subject: "Test Subject",
      html: "<p>Hello World</p>",
      senderName: "Custom Sender",
    };

    await sendEmailWithTransport(mockTransporter as Transporter, params);

    const mailOptions = sendMailMock.mock.calls[0]![0];
    expect(mailOptions.from).toBe('"Custom Sender" <default@example.com>');
  });

  it("should handle attachments", async () => {
    sendMailMock.mockResolvedValue({
      messageId: "<mock-uuid@test.com>",
      accepted: ["test@example.com"],
    });

    const params = {
      to: "test@example.com",
      subject: "Test with attachment",
      text: "See attached.",
      attachments: [
        {
          filename: "test.txt",
          content: "hello world",
          contentType: "text/plain",
        },
      ],
    };

    await sendEmailWithTransport(mockTransporter as Transporter, params);

    const mailOptions = sendMailMock.mock.calls[0]![0];
    expect(mailOptions.attachments).toHaveLength(1);
    expect(mailOptions.attachments[0].filename).toBe("test.txt");
  });

  it("should handle ICS alternatives", async () => {
    sendMailMock.mockResolvedValue({
      messageId: "<mock-uuid@test.com>",
      accepted: ["test@example.com"],
    });

    const params = {
      to: "test@example.com",
      subject: "Meeting Invite",
      text: "Please accept.",
      ics: "BEGIN:VCALENDAR...",
    };

    await sendEmailWithTransport(mockTransporter as Transporter, params);

    const mailOptions = sendMailMock.mock.calls[0]![0];
    expect(mailOptions.alternatives).toHaveLength(1);
    expect(mailOptions.alternatives[0].contentType).toContain("text/calendar");
    expect(mailOptions.alternatives[0].content).toBe("BEGIN:VCALENDAR...");
  });

  it("should throw an error if sending fails", async () => {
    const error = new Error("SMTP Error");
    sendMailMock.mockRejectedValue(error);

    const params = {
      to: "test@example.com",
      subject: "Test Subject",
      text: "This will fail",
    };

    await expect(
      sendEmailWithTransport(mockTransporter as Transporter, params)
    ).rejects.toThrow(
      "Failed to send email. SMTP host=unknown-host, Message-ID=<mock-uuid@test.com>, to=test@example.com, cc=, bcc=. Error: SMTP Error"
    );
  });

  it("should throw an error if no recipients are accepted", async () => {
    sendMailMock.mockResolvedValue({
      messageId: "<mock-uuid@test.com>",
      accepted: [],
      rejected: ["test@example.com"],
      response: "550 User unknown",
    });

    const params = {
      to: "test@example.com",
      subject: "Test Subject",
      text: "This will be rejected",
    };

    await expect(
      sendEmailWithTransport(mockTransporter as Transporter, params)
    ).rejects.toThrow(
      "SMTP did not accept recipients. accepted= rejected=test@example.com response=550 User unknown envelope={}"
    );
  });

  it("should verify transporter if SMTP_VERIFY_ON_SEND is true", async () => {
    process.env.SMTP_VERIFY_ON_SEND = "true";
    sendMailMock.mockResolvedValue({
      messageId: "<mock-uuid@test.com>",
      accepted: ["test@example.com"],
    });

    const params = {
      to: "test@example.com",
      subject: "Test Verify",
      text: "...",
    };

    await sendEmailWithTransport(mockTransporter as Transporter, params);

    expect(verifyMock).toHaveBeenCalledOnce();
    delete process.env.SMTP_VERIFY_ON_SEND;
  });
});