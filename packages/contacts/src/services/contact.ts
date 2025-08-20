// Removed path/fs usage; attachments are handled in-memory

import type { ServiceResponse } from "@repo/shared/interfaces/http/response";

import { createTransporter } from "@repo/shared/processors/email/createTransporter";

import { renderEmailTemplateProcessor } from "@repo/shared/processors/email/renderEmailTemplateProcessor";
import { sendEmailProcessor } from "@repo/shared/processors/email/sendEmailProcessor";
import type { CreateContactPayload } from "../schemas/contact";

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
  payload: CreateContactPayload
): Promise<ServiceResponse> => {
  try {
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

    const emailParams = {
      to: payload?.toEmail,
      subject: emailSubject, // Email subject
      attachments,
    };

    const template = {
      contentFileName: "contactCreated",
      baseData,
      greetingsData,
      contentData,
    };

    // Call the email processors to send the email
    const transporter = createTransporter();
    const html = await renderEmailTemplateProcessor(template);
    const msgId = await sendEmailProcessor(transporter, {
      ...emailParams,
      html,
    });

    // No files written to disk; nothing to clean up

    // Create a new contact
    return {
      status: 200,
      message: "Email sent successfully",
    };
  } catch (error) {
    return {
      status: 500,
      message: "Internal server error",
    };
  }
};
