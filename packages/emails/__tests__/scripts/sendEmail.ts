import {
  createTransport,
  verifyTransporter,
} from "../../src/processors/createTransporter";
import { renderEmailTemplateProcessor } from "../../src/processors/renderEmailTemplate";
import { sendEmailProcessor } from "../../src/processors/sendEmail";
import type { emailTemplate } from "../../src/schemas/templateParameters";
import type { sendEmail } from "../../src/schemas/email";

const handler = async () => {
  const transporter = createTransport({
    smtp: {
      host: "smtp.gmail.com",
      port: 465,
      user: "vijay.ambaliya098@gmail.com",
      password: "upvm btxp mpim qlaj",
    },
    transporterOptions: {
      debug: false,
    },
    sender: {
      from: "vijay.ambaliya098@gmail.com",
      alias: "Software Engineer",
    },
  });

  await verifyTransporter(transporter);

  const emailTemplate: emailTemplate = {
    logo: {
      logo: {
        url: "https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?q=80&w=2069&auto=format&fit=crop",
        alt: "Test Logo",
        width: 200,
      },
    },
    body: {
      title: "Test Title",
      message: "Test Message",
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
  const { html, text, inline } = await renderEmailTemplateProcessor(
    "userMessage",
    emailTemplate,
  );

  const sendEmail: sendEmail = {
    to: {
      name: "Vijay TEST",
      address: "vijay.ambaliya098@gmail.com",
    },
    subject: "This is test email",
    html,
    attachments: [
      {
        filename: "test.txt",
        content: "test content",
        contentType: "text/plain",
      },
    ],
  };

  await sendEmailProcessor(transporter, sendEmail);

  console.log(html);
};
handler()
  .then(() => console.log("DONE...."))
  .catch((err) => console.error("ERROR....", err));