import nodemailer, { Transporter } from "nodemailer";
import { describe, test, expect, beforeAll, beforeEach } from "bun:test";
import { createTransport } from "../src/processors/createTransporter";
import { renderEmailTemplateProcessor } from "../src/processors/renderEmailTemplate";
import { sendEmail } from "../src/services/sendEmail";
import type {
  smtpConfig,
  senderConfig,
  createTransporter,
} from "../src/schemas/email";
import type { emailTemplate } from "../src/schemas/templateParameters";
import type { sendEmail as SendEmailPayload } from "../src/schemas/email";
import { TEST_EMAIL_CONFIG } from "./configs/testConfig";

const createTestTransport = (config) => {
  const transporter = createTransport(config);
  // Override secure setting and port for test accounts
  if (config.smtp.host.includes("ethereal.email")) {
    const transporterWithOptions = transporter as unknown as {
      options: { secure: boolean; port: number };
      transporter: { options: { secure: boolean; port: number } };
    };
    transporterWithOptions.options.secure = false;
    transporterWithOptions.options.port = 587;
    transporterWithOptions.transporter.options.secure = false;
    transporterWithOptions.transporter.options.port = 587;
    console.info(
      "Overridden secure setting to false and port to 587 for test account",
    );
  }

  return transporter;
};

describe("Email Sending Tests", async () => {
  let transporter: Transporter;
  let smtpConfig: smtpConfig;
  let senderConfig: senderConfig;
  let transporterOptions: createTransporter;
  let recipientConfig;

  const testAccount = await nodemailer.createTestAccount();

  beforeAll(() => {
    process.env.SMTP_HOST = String(testAccount.smtp.host);
    process.env.SMTP_PORT = String(testAccount.smtp.port);
    process.env.SMTP_USER = String(testAccount.user);
    process.env.SMTP_PASSWORD = String(testAccount.pass);
    process.env.EMAIL_TEMPLATE_DIR = "templates";
    process.env.EMAIL_SECURE = "false";
    process.env.EMAIL_REQUIRE_TLS = "true";
    process.env.EMAIL_REJECT_UNAUTHORIZED = "false";
    process.env.EMAIL_DEBUG = "true";
    process.env.EMAIL_FROM = String(testAccount.user);
    process.env.EMAIL_ALIAS = "Test Sender";
  });

  beforeEach(() => {
    smtpConfig = {
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      user: testAccount.user,
      password: testAccount.pass,
    };

    senderConfig = {
      from: testAccount.user,
      alias: "Test Sender",
    };

    transporterOptions = {
      debug: true,
    };

    recipientConfig = {
      to: TEST_EMAIL_CONFIG.recipient.to,
      cc: TEST_EMAIL_CONFIG.recipient.cc,
      bcc: TEST_EMAIL_CONFIG.recipient.bcc,
    };

    transporter = createTestTransport({
      smtp: smtpConfig,
      transporterOptions,
      sender: senderConfig,
    });
  });

  test("should complete full email sending workflow with schema validation", async () => {
    // 1. Test basic text email
    const textEmailParams: SendEmailPayload = {
      to: recipientConfig.to,
      subject: "Test Text Email",
      text: "This is a test email message.",
    };

    const textMessageId = await sendEmail(textEmailParams, transporter);
    expect(textMessageId).toBeDefined();
    expect(typeof textMessageId).toBe("string");

    // 2. Test HTML email
    const htmlEmailParams: SendEmailPayload = {
      to: recipientConfig.to,
      subject: "Test HTML Email",
      html: "<h1>Hello World</h1><p>This is a test email.</p>",
    };

    const htmlMessageId = await sendEmail(htmlEmailParams, transporter);
    expect(htmlMessageId).toBeDefined();
    expect(typeof htmlMessageId).toBe("string");

    // 3. Test combined HTML and text email
    const combinedEmailParams: SendEmailPayload = {
      to: recipientConfig.to,
      subject: "Test Combined Email",
      html: "<h1>Hello World</h1><p>This is a test email.</p>",
      text: "Hello World\n\nThis is a test email.",
    };

    const combinedMessageId = await sendEmail(combinedEmailParams, transporter);
    expect(combinedMessageId).toBeDefined();
    expect(typeof combinedMessageId).toBe("string");

    // 4. Test multiple recipients
    const multiRecipientParams: SendEmailPayload = {
      to: [recipientConfig.to, recipientConfig.to],
      cc: recipientConfig.cc,
      bcc: recipientConfig.bcc,
      subject: "Test Multi-Recipient Email",
      text: "This is a test email to multiple recipients.",
    };

    const multiMessageId = await sendEmail(multiRecipientParams, transporter);
    expect(multiMessageId).toBeDefined();
    expect(typeof multiMessageId).toBe("string");

    // 5. Test email with attachments
    const attachmentEmailParams: SendEmailPayload = {
      to: recipientConfig.to,
      subject: "Test Email with Attachments",
      text: "This email has attachments.",
      attachments: [
        {
          filename: "test.txt",
          content: "This is test file content",
          contentType: "text/plain",
          sizeBytes: 25,
        },
      ],
    };

    const attachmentMessageId = await sendEmail(
      attachmentEmailParams,
      transporter,
    );
    expect(attachmentMessageId).toBeDefined();
    // expect(typeof attachmentMessageId).toBe("string");

    // 6. Test email with inline attachments
    const inlineAttachmentParams: SendEmailPayload = {
      to: recipientConfig.to,
      subject: "Test Email with Inline Attachments",
      html: '<p>Check out this image: <img src="cid:test-image.png" alt="Test" style="max-width: 200px; height: auto;"></p>',
      attachments: [
        {
          filename: "test-image.png",
          content: "test-image-base64",
          contentType: "image/png",
          cid: "test-image.png",
          contentDisposition: "inline",
          sizeBytes: 100,
        },
      ],
    };

    const inlineMessageId = await sendEmail(
      inlineAttachmentParams,
      transporter,
    );
    expect(inlineMessageId).toBeDefined();
    expect(typeof inlineMessageId).toBe("string");

    // 7. Test email with custom headers
    const headerEmailParams: SendEmailPayload = {
      to: recipientConfig.to,
      subject: "Test Email with Headers",
      text: "This email has custom headers.",
      headers: {
        "X-Priority": "1",
        "X-Campaign-ID": "test-campaign",
        "X-Custom-Header": "test-value",
      },
    };

    const headerMessageId = await sendEmail(headerEmailParams, transporter);
    expect(headerMessageId).toBeDefined();
    expect(typeof headerMessageId).toBe("string");

    // 8. Test full workflow: template rendering + email sending
    const template: emailTemplate = {
      salutation: {
        firstname: "John",
        surname: "Doe",
      },
      body: {
        title: "Welcome to our service!",
        message: "Thank you for joining us.",
        highlights: ["Feature 1", "Feature 2"],
      },
      signoff: {
        company: "Ihr Systemica Team",
      },
      footer: {
        company: "Systemica - Systemisch Erleben",
        streetAddress: "Einsteinstraße 35",
        postalCode: "89077",
        city: "Ulm",
        email: "kontakt@systemica-institut.de",
        website: "https://www.systemica-institut.de",
        vatId: "DE328932264",
        phone: "+4973171886240",
      },
    };

    const { html, text } = await renderEmailTemplateProcessor(
      "letter",
      template,
    );
    expect(html).toContain("John Doe");
    expect(html).toContain("Ihr Systemica Team");
    expect(html).toContain("Systemica - Systemisch Erleben");
    expect(text).toContain("John Doe");
    expect(text).toContain("Ihr Systemica Team");

    const workflowEmailParams: SendEmailPayload = {
      to: recipientConfig.to,
      subject: "Welcome to Acme Corp!",
      html,
      text,
    };

    const workflowMessageId = await sendEmail(workflowEmailParams, transporter);
    expect(workflowMessageId).toBeDefined();
    expect(typeof workflowMessageId).toBe("string");
  }, 120000);

  test("should throw error for invalid email addresses", async () => {
    const emailParams: SendEmailPayload = {
      to: "invalid-email",
      subject: "Test Email",
      text: "This should fail.",
    };

    expect(sendEmail(emailParams, transporter)).rejects.toThrow(
      "Email validation failed",
    );
  });

  test("should throw error for missing content", async () => {
    const emailParams: SendEmailPayload = {
      to: recipientConfig.to,
      subject: "Test Email",
      // missing html and text
    };

    expect(sendEmail(emailParams, transporter)).rejects.toThrow(
      "Email validation failed",
    );
  });

  test("should throw error for invalid subject with newlines", async () => {
    const emailParams: SendEmailPayload = {
      to: recipientConfig.to,
      subject: "Test\nEmail", // contains newline
      text: "This should fail.",
    };

    expect(sendEmail(emailParams, transporter)).rejects.toThrow(
      "Email validation failed",
    );
  });

  test("should throw error for invalid headers", async () => {
    const emailParams: SendEmailPayload = {
      to: recipientConfig.to,
      subject: "Test Email",
      text: "This should fail.",
      headers: {
        from: "invalid@example.com", // reserved header
      },
    };

    expect(sendEmail(emailParams, transporter)).rejects.toThrow(
      "Email validation failed",
    );
  });

  test("should throw error for invalid transporter", async () => {
    const emailParams: SendEmailPayload = {
      to: recipientConfig.to,
      subject: "Test Email",
      text: "This should fail.",
    };

    expect(sendEmail(emailParams, {} as Transporter)).rejects.toThrow(
      "No valid transporter provided",
    );
  });

  test("should handle attachment size limits", async () => {
    const emailParams: SendEmailPayload = {
      to: recipientConfig.to,
      subject: "Test Email with Large Attachment",
      text: "This should fail due to size limit.",
      attachments: [
        {
          filename: "large-file.txt",
          content: "x".repeat(25 * 1024 * 1024), // 25MB
          contentType: "text/plain",
          sizeBytes: 25 * 1024 * 1024,
        },
      ],
    };

    expect(sendEmail(emailParams, transporter)).rejects.toThrow(
      "Total attachments size exceeds",
    );
  });

  test("should handle recipient limits", async () => {
    const recipients = Array(101)
      .fill(0)
      .map((_, i) => `recipient${i}@example.com`);

    const emailParams: SendEmailPayload = {
      to: recipients,
      subject: "Test Email with Too Many Recipients",
      text: "This should fail due to recipient limit.",
    };

    expect(sendEmail(emailParams, transporter)).rejects.toThrow(
      "Total recipients (to+cc+bcc) exceeds",
    );
  });

  test("should handle error in template rendering", async () => {
    const invalidTemplate = {
      salutation: {
        firstname: "John",
        // missing surname
      },
    };

    expect(
      renderEmailTemplateProcessor("letter", invalidTemplate as emailTemplate),
    ).rejects.toThrow("Template validation failed");
  });

  test("should handle error in email sending", async () => {
    const template: emailTemplate = {
      salutation: "Hello",
      body: "Test message",
      signoff: "Thanks",
      footer: "Footer",
    };

    const { html, text } = await renderEmailTemplateProcessor(
      "letter",
      template,
    );

    const invalidEmailParams: SendEmailPayload = {
      to: "invalid-email",
      subject: "Test Email",
      html,
      text,
    };

    expect(sendEmail(invalidEmailParams, transporter)).rejects.toThrow(
      "Email validation failed",
    );
  });
});
