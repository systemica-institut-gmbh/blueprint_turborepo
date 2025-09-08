import type { SendMailOptions, Transporter } from "nodemailer";
import type { Attachment } from "nodemailer/lib/mailer";
import { getConfig } from "../configs";
import { createTransporter } from "./createTransporter";
import { v4 as uuidv4 } from "uuid"; // npm install uuid

/**
 * Sends an email with proper MIME structure, headers, and attachments.
 * @param params - Email options (to, subject, html, text, attachments, inline, ics, cc, bcc, replyTo, headers).
 * @returns Promise<string> - The message ID of the sent email.
 * @throws Error - If sending fails, with details on recipients, SMTP host, and Message-ID.
 */
export const sendEmailWithTransport = async (
  transporter: Transporter,
  params: SendMailOptions & { ics?: string | Buffer; headers?: Record<string, string> }
): Promise<string> => {

  const emailConfig = getConfig();
  const messageIdDomain = emailConfig.messageIdDomain || "psyscreen.de";
  

  try {
    // Generate stable Message-ID (idempotent on retries)
    const messageId = params.messageId || `<${uuidv4()}@${messageIdDomain}>`;

    // Set headers
    const headers = {
      Date: new Date().toUTCString(),
      "Message-ID": messageId,
      ...(params.headers || {}), // Custom ASCII headers
    };

    // Passthrough addressing (string, array, or object)
    const { to, cc, bcc, replyTo } = params;

    // Visible From header (can be branded name), but force the actual email address
    // to the authenticated SMTP user's address (emailConfig.defaultFrom)
    const parseAddress = (val?: string): { name?: string; address?: string } => {
      if (!val) return {};
      const match = val.match(/^(.*)<([^>]+)>\s*$/);
      if (match) {
        const rawName = (match[1] ?? "").trim();
        const name = rawName.replace(/^"|"$/g, "") || undefined;
        const address = (match[2] ?? "").trim();
        return { name, address };
      }
      // no display name, just address
      return { address: val.trim() };
    };

    const defaultFromParsed = parseAddress(emailConfig.defaultFrom);
    const requestedFromParsed = parseAddress(typeof params.from === "string" ? params.from : (params.from as any)?.address);
    const fromAddress = defaultFromParsed.address!;
    const displayName = requestedFromParsed.name || defaultFromParsed.name;
    const normalizedFrom = displayName ? `"${displayName}" <${fromAddress}>` : fromAddress;

    // Build attachments (real files and inline)
    const attachments: Attachment[] = [
      ...(params.attachments || []).map((att: any): Attachment => ({
        filename: att.filename,
        ...(att.content ? { content: att.content } : att.path ? { path: att.path } : {}),
        contentType: att.contentType,
        encoding: att.encoding,
        cid: att.cid,
        contentDisposition: att.contentDisposition as "inline" | "attachment" | undefined,
      })),
    ];

    // .ics support
    if (params.ics) {
      attachments.push({
        filename: "invite.ics",
        content: params.ics,
        contentType: "text/calendar",
        encoding: "utf-8",
      });
      // Add to alternatives for calendar invites
      params.alternatives = params.alternatives || [];
      params.alternatives.push({
        contentType: "text/calendar; method=REQUEST; charset=UTF-8",
        content: params.ics,
      });
    }

    // Helpers to normalize address shapes for envelope (strings only)
    const addressToArray = (value: SendMailOptions["to"]): string[] => {
      if (!value) return [];
      const mapOne = (v: any): string => (typeof v === "string" ? v : v?.address) as string;
      if (Array.isArray(value)) return value.map(mapOne).filter(Boolean) as string[];
      return [mapOne(value)];
    };

    const addressToString = (value: SendMailOptions["from"]): string | undefined => {
      if (!value) return undefined;
      return typeof value === "string" ? value : value.address;
    };

    // SMTP MAIL FROM must use authenticated identity to avoid rejections
    const envelopeFrom = addressToString(emailConfig.defaultFrom);
    const envelopeTo = [
      ...addressToArray(to),
      ...addressToArray(cc as any),
      ...addressToArray(bcc as any),
    ].filter(Boolean);


    console.log("............................................." );

    console.log("attachments", attachments);
    

    // MIME structure: multipart/mixed > multipart/alternative (text, html, ics) > multipart/related (inline)
    const mailOptions: SendMailOptions = {
      from: (params as any).from ?? normalizedFrom,
      to: envelopeTo,
      cc,
      bcc,
      replyTo,
      subject: params.subject,
      text: params.text, 
      html: params.html,
      attachments,
      alternatives: params.alternatives,
      headers,
      envelope: { from: defaultFromParsed.address || false, to: envelopeTo },
    };

    if (String(process.env.SMTP_VERIFY_ON_SEND || "").toLowerCase() === "true") {
      await transporter.verify();
    }

    const info = await transporter.sendMail(mailOptions);
    const accepted = Array.isArray((info as any)?.accepted) ? (info as any).accepted : [];
    const rejected = Array.isArray((info as any)?.rejected) ? (info as any).rejected : [];

    if (String(process.env.SMTP_DEBUG || "").toLowerCase() === "true") {
      console.info("[SMTP] sendMail result:", {
        messageId: info.messageId,
        response: (info as any)?.response,
        envelope: (info as any)?.envelope,
        accepted,
        rejected,
      });
    }

    if (accepted.length === 0 || rejected.length > 0) {
      throw new Error(
        `SMTP did not accept recipients. accepted=${accepted.join(",")} rejected=${rejected.join(",")} response=${(info as any)?.response || ""} envelope=${JSON.stringify((info as any)?.envelope)}`
      );
    }

    return info.messageId;
  } catch (error) {
    const errorMsg = `Failed to send email to ${params.to}, SMTP host: ${emailConfig.emailHost}, Message-ID: ${params.messageId || "none"}: ${error}`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }
};

export const sendEmail = async (
  params: SendMailOptions & { ics?: string | Buffer; headers?: Record<string, string> }
): Promise<string> => {
  const transporter = createTransporter();
  return sendEmailWithTransport(transporter, params);
};

export const sendEmailProcessor = async (
  arg1: Transporter | (SendMailOptions & { ics?: string | Buffer; headers?: Record<string, string> }),
  arg2?: SendMailOptions & { ics?: string | Buffer; headers?: Record<string, string> }
): Promise<string> => {
  if (arg2) {
    return sendEmailWithTransport(arg1 as Transporter, arg2);
  }
  return sendEmail(arg1 as any);
};
