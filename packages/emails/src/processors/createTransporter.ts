import nodemailer from "nodemailer";
import { htmlToText } from "html-to-text";
import SMTPTransport from "nodemailer/lib/smtp-transport";

import {
  createTransporterSchema,
  smtpConfigSchema,
  senderConfigSchema,
  type createTransporter,
  type smtpConfig,
  type senderConfig,
} from "../schemas/email";
import { updateConfig } from "../configs/email";

/**
 * Utility function to pick only defined (non-undefined) properties from an object
 * @param obj - The object to filter
 * @returns Object containing only defined properties
 */
const omitUndefined = <T extends Record<string, any>>(obj: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(obj).filter(([_, v]) => v !== undefined),
  ) as Partial<T>;

const formatEmailWithAlias = (
  alias?: string,
  address?: string,
): string | undefined => {
  if (alias && address) return `"${alias}" <${address}>`;
  if (address) return address;
  if (alias) return alias;
  return undefined;
};

export const createTransport = ({
  smtp,
  transporterOptions,
  sender,
}: {
  smtp: smtpConfig;
  transporterOptions?: createTransporter;
  sender?: senderConfig;
}): nodemailer.Transporter => {
  const validatedSmtp = smtpConfigSchema.parse(smtp);
  const validatedTransporter =
    createTransporterSchema.parse(transporterOptions);

  const validatedSender = sender ? senderConfigSchema.parse(sender) : undefined;

  const { host, port, user, password } = validatedSmtp;

  // Create base transport options
  const tlsOptions: SMTPTransport.Options["tls"] = {};

  // Add TLS options if defined
  if (validatedTransporter.tlsMinVersion) {
    tlsOptions.minVersion = validatedTransporter.tlsMinVersion;
  }
  if (validatedTransporter.rejectUnauthorized !== undefined) {
    tlsOptions.rejectUnauthorized = validatedTransporter.rejectUnauthorized;
  }

  // Create transport options with required properties
  const transportOptions: SMTPTransport.Options = {
    host,
    port,
    auth: {
      user,
      pass: password,
    },
    secure: validatedTransporter.secure,
    requireTLS: validatedTransporter.requireTLS,
    ...omitUndefined({
      pool: validatedTransporter.pool,
      maxConnections: validatedTransporter.maxConnections,
      maxMessages: validatedTransporter.maxMessages,
      rateDelta: validatedTransporter.rateDelta,
      rateLimit: validatedTransporter.rateLimit,
      connectionTimeout: validatedTransporter.connectionTimeout,
      greetingTimeout: validatedTransporter.greetingTimeout,
      socketTimeout: validatedTransporter.socketTimeout,
      dnsTimeout: validatedTransporter.dnsTimeout,
      tls: Object.keys(tlsOptions).length ? tlsOptions : undefined,
      name: validatedTransporter.servername,
      messageIdDomain: validatedTransporter.messageIdDomain,
      debug: validatedTransporter.debug,
      logger: validatedTransporter.debug,
    }),
    disableFileAccess: true,
    disableUrlAccess: true,
  };

  const mailOptions = {
    from: formatEmailWithAlias(validatedSender?.alias, validatedSender?.from),
  };

  const transporter = nodemailer.createTransport(transportOptions, {
    ...omitUndefined(mailOptions),
  });

  // Add HTML to text conversion if options are provided
  if (validatedTransporter.htmlToTextOptions) {
    transporter.use("compile", (mail, callback) => {
      try {
        const data = mail.data as { html?: string; text?: string };
        if (data?.html && !data.text) {
          data.text = htmlToText(
            data.html,
            validatedTransporter.htmlToTextOptions,
          );
        }
      } catch (error) {
        console.error("Error compiling email:", error);
      } finally {
        callback();
      }
    });
  }

  if (validatedTransporter.debug) {
    const sanitized = { ...transportOptions };
    if (sanitized.auth)
      sanitized.auth = { user: sanitized.auth.user, pass: "[REDACTED]" };
    console.info("[SMTP] Transporter configured:", {
      ...sanitized,
      ...validatedSender,
    });
  }

  // update config
  updateConfig({
    senderDetails: validatedSender,
    transporterOptions: { ...validatedTransporter },
    emailHost: host,
  });

  return transporter;
};

interface TransporterVerification {
  success: boolean;
  message: string;
  status?: number;
}

export async function verifyTransporter(
  t: nodemailer.Transporter,
): Promise<TransporterVerification> {
  try {
    await t.verify();
    return {
      success: true,
      status: 200,
      message: "SMTP connection verified successfully",
    };
  } catch (error) {
    return {
      success: false,
      status: 500,
      message:
        error instanceof Error
          ? error.message
          : "Failed to verify SMTP connection",
    };
  }
}
