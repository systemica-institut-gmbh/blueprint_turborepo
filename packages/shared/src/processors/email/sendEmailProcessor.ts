import type { SendMailOptions, Transporter } from "nodemailer";
import { getConfig } from "../../../../configs/src/email";

/**
 * Converts HTML content to plain text.
 * @param {string} html - The HTML content to convert.
 * @returns {string} - The plain text representation of the HTML content.
 */
export const convertHtmlToPlainText = (html: string): string => {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "") // Remove <style> tags and their contents
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "") // Remove <script> tags and their contents
    .replace(/<br\s*\/?>/gi, "\n") // Replace <br> tags with newlines
    .replace(/<\/p>/gi, "\n\n") // Replace </p> tags with double newlines
    .replace(/<[^>]+>/g, "") // Remove all other HTML tags
    .replace(/\n\s*\n/g, "\n\n") // Remove extra blank lines
    .trim(); // Remove leading/trailing whitespace
};

/**
 * Sends an email using nodemailer.
 * @param {string} params.to - The recipient's email address.
 * @param {string} params.subject - The subject of the email.
 * @param {string} params.message - The HTML content of the email.
 * @param {Array<{ filename: string; path: string; content: string; encoding: string }>} [params.attachments] - Optional attachments for the email.
 * @param {string[]} [params.cc] - Optional CC addresses.
 * @param {string[]} [params.bcc] - Optional BCC addresses.
 * @param {string[]} [params.replyTo] - Optional reply-to addresses.
 * @returns {Promise<string | undefined>} - The message ID of the sent email.
 * @throws {Error} - Throws an error if the email sending fails.
 */
export const sendEmailProcessor = async (
  transporter: Transporter,
  emailParams: SendMailOptions,
): Promise<string | undefined> => {
  try {
    const emailConfig = getConfig();
    const from = emailConfig.emailFrom;

    // Send the email and return the message ID
    const info = await transporter.sendMail({
      ...emailParams,
      from,
      text: convertHtmlToPlainText(emailParams?.html as string),
    });

    return info.messageId;
  } catch (error) {
    throw new Error(`Failed to send email to ${emailParams?.to}: ${error}`);
  }
};
