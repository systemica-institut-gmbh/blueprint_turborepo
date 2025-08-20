import { getConfig } from "../../config/email/emailConfig";
import nodemailer from "nodemailer";

let transporter: nodemailer.Transporter | null = null;

/**
 * Returns a nodemailer transporter instance, creating one if it doesn't already exist.
 * @returns {nodemailer.Transporter} - The nodemailer transporter instance.
 * @throws {Error} - Throws an error if email configuration is not properly set.
 */
export const createTransporter = (): nodemailer.Transporter => {
  if (!transporter) {
    const emailConfig = getConfig();

    console.log(emailConfig);

    const host = emailConfig.emailHost;
    const port = emailConfig.emailPort;
    const user = emailConfig.emailUser;
    const pass = emailConfig.emailPassword;

    if (!host || !port || !user || !pass) {
      throw new Error(
        "Email configuration is not properly set. Please check your email configuration."
      );
    }

    transporter = nodemailer.createTransport({
      host,
      port,
      auth: { user, pass },
      pool: true, // Enable connection pooling
      maxConnections: 5, // Adjust the number of connections as needed
      maxMessages: 100, // Adjust the number of messages per connection
      rateDelta: 2000, // Rate limit: Max messages per second
      rateLimit: 5, // Rate limit: Max messages per connection
    });
  }
  return transporter;
};
