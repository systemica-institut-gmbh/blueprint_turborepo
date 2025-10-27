// Removed path/fs usage; attachments are handled in-memory

import type { ServiceResponse } from "@repo/hono";

import { createTransport } from "@repo/emails";
import { renderEmailTemplateProcessor } from "@repo/emails";
import { sendEmailProcessor } from "@repo/emails";
import type { CreateContactPayload } from "../schemas";

/**
 * Handles creating a new contact.
 * @async
 * @function createContactService
 * @param {object} requestBody - Contact form data.
 * @param {string} requestBody.titlePrefix - The title prefix for the contact.
 * @param {string} requestBody.title - The contact's title.
 * @param {string} requestBody.firstName - The contact's first name.
 * @param {string} requestBody.lastName - The contact's last name.
 * @param {string} requestBody.email - The contact's email.
 * @param {string} requestBody.message - The contact's message.
 * @param {string} requestBody.toEmail - The email address that the contact email should be sent to.
 * @param {string} requestBody.anlage - The path to the attachment file.
 * @returns {Promise<Object>} Response object containing status, message, and data.
 */

export const createContactService = async (
  payload: CreateContactPayload,
): Promise<ServiceResponse> => {
  // Prepare data for email templates
  const emailSubject = "Neue Anfrage";
  const greetingName = "";
  const greetingsData = {
    recipientGreetingName: greetingName,
  };
  const contentData = {
    titlePrefix: payload?.titlePrefix || "",
    title: payload?.title || "",
    firstName: payload?.firstName,
    lastName: payload?.lastName,
    email: payload?.email,
    message: payload?.message,
  };
  const baseData = {
    emailSubject: emailSubject,
  };

  // Build Nodemailer-compatible attachments from a File/Blob
  let attachments:
    | Array<{ filename?: string; content?: Buffer; contentType?: string }>
    | undefined;
  if (payload?.attachment) {
    const file = payload.attachment;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const filename = file.name;
    const contentType = file.type;
    attachments = [
      {
        filename,
        content: buffer,
        contentType,
      },
    ];
  }

  // Build email payload for @repo/emails
  const templateName = "contactCreated";
  const transporter = createTransport({
    smtp: {
      host: process.env.SMTP_HOST as string,
      port: Number(process.env.SMTP_PORT || 465),
      user: process.env.SMTP_USER as string,
      password: process.env.SMTP_PASSWORD as string,
    },
    transporterOptions: {
      secure: true,
      requireTLS: true,
      rejectUnauthorized: true,
    },
    sender: {
      from: process.env.EMAIL_FROM as string,
      alias: process.env.EMAIL_ALIAS as string | undefined,
    },
  });

  const { html, text } = await renderEmailTemplateProcessor(templateName, {
    baseData,
    greetingsData,
    contentData,
  } as any);

  // Map our attachments to nodemailer Attachment[] (Uint8Array)
  const nmAttachments = attachments?.map((a) => ({
    filename: a.filename,
    content: a.content ? new Uint8Array(a.content) : undefined,
    contentType: a.contentType,
    sizeBytes: a.content?.byteLength,
  })) as any;

  const msgId = await sendEmailProcessor(transporter, {
    to: payload?.toEmail,
    subject: emailSubject,
    html,
    text,
    attachments: nmAttachments,
  } as any);

  // No files written to disk; nothing to clean up

  // Create a new contact
  return {
    status: 200,
    message: "Email sent successfully",
  };
};
