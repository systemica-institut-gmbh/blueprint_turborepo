import {
  createTransport,
  verifyTransporter,
} from "../../src/processors/createTransporter";
import { renderEmailTemplateProcessor } from "../../src/processors/renderEmailTemplate";
import { sendEmailProcessor } from "../../src/processors/sendEmail";
import type { emailTemplate } from "../../src/schemas/templateParameters";
import type { sendEmail } from "../../src/schemas/email";
import { TEST_EMAIL_CONFIG } from "../configs/testConfig";

const handler = async () => {
  const transporter = createTransport({
    smtp: {
      host: TEST_EMAIL_CONFIG.smtp.host,
      port: TEST_EMAIL_CONFIG.smtp.port,
      user: TEST_EMAIL_CONFIG.smtp.user,
      password: TEST_EMAIL_CONFIG.smtp.password,
    },
    transporterOptions: {
      debug: false,
    },
    sender: {
      from: TEST_EMAIL_CONFIG.sender.from,
      alias: TEST_EMAIL_CONFIG.sender.alias,
    },
  });

  await verifyTransporter(transporter);

  const emailTemplate: emailTemplate = {
    logo: {
      logo: {
        url: "https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?q=80&w=2069&auto=format&fit=crop",
        alt: "Test Logo",
        width: 150,
      },
    },
    body: {
      letterContent: "Please find the attached document.",
    },
    salutation: {
      firstname: "Srejon",
      surname: "Khan",
    },
    signoff: {
      company: "Acme Corporation GmbH",
    },
    footer: {
      company: "Acme Corporation GmbH",
      firstname: "Hans",
      surname: "Müller",
      streetAddress: "Friedrichstrasse 123",
      postalCode: "10117",
      city: "Berlin",
      vatId: "DE276543210",
      phone: "+49 30 1234567",
      email: "hans.muller@acme-corp.com",
      website: "https://www.acme-corp.com",
    },
  };
  const { html, text } = await renderEmailTemplateProcessor(
    "letter",
    emailTemplate,
  );

  const sendEmail: sendEmail = {
    to: TEST_EMAIL_CONFIG.recipient.to,
    subject: "This is test email",
    html,
    text,
    attachments: [
      // 1. String content attachment (requires sizeBytes)
      {
        filename: "text-document.txt",
        content: "This is a text document with some content for testing.",
        contentType: "text/plain",
        sizeBytes: 54, // Length of the string content
        contentDisposition: "attachment",
      },
    ],
  };

  const messageId = await sendEmailProcessor(transporter, sendEmail);
  console.info("Message ID:", messageId);
};

handler()
  .then(() => console.info("DONE...."))
  .catch((err) => console.error("ERROR....", err));
