import type { SendMailOptions, Transporter } from "nodemailer";
import nodemailer from "nodemailer";
import type { Attachment } from "nodemailer/lib/mailer";
import { v4 as uuidv4 } from "uuid";
import { promises as dns } from "dns";
import net from "net";
import { ZodError } from "zod";
import { getEmailConfig } from "../configs/email";
import type { sendEmail, EmailAddresses } from "../schemas/email";
import { sendEmailSchema } from "../schemas/email";

const sanitizeHeaderValue = (value: string): string => {
  if (typeof value !== "string") return "";
  // Remove CR, LF, and NULL bytes to prevent header injection
  return value.replace(/[\r\n\0]/g, "").trim();
};

const sanitizeHeaders = (
  headers: Record<string, string> = {},
): Record<string, string> => {
  const sanitized: Record<string, string> = {};

  for (const [key, value] of Object.entries(headers)) {
    if (
      key &&
      typeof key === "string" &&
      value !== undefined &&
      value !== null
    ) {
      const cleanKey = sanitizeHeaderValue(key);
      const cleanValue = sanitizeHeaderValue(String(value));
      if (cleanKey && cleanValue) {
        sanitized[cleanKey] = cleanValue;
      }
    }
  }

  return sanitized;
};

// SSRF guard helpers (block private/loopback/link-local IPs and require HTTPS)
const isPrivateIPv4 = (ip: string): boolean => {
  const parts = ip.split(".").map((x) => Number(x));
  if (
    parts.length !== 4 ||
    parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)
  )
    return false;
  const a = parts[0]!;
  const b = parts[1]!;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  return false;
};

const isPrivateIPv6 = (ip: string): boolean => {
  const v = ip.toLowerCase();
  if (v === "::1") return true;
  if (v.startsWith("fe80:")) return true;
  if (v.startsWith("fc") || v.startsWith("fd")) return true;
  return false;
};

const isSafeRemoteUrl = async (urlStr: string): Promise<boolean> => {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== "https:") return false;

    const host = u.hostname;

    // If it's an IP literal, validate directly
    const ipType = net.isIP(host);
    if (ipType === 4) return !isPrivateIPv4(host);
    if (ipType === 6) return !isPrivateIPv6(host);

    // Perform DNS lookup to resolve IP and check for private addresses
    const config = getEmailConfig();
    const DNS_TIMEOUT = config.transporterOptions?.dnsTimeout;
    const records = (await Promise.race([
      dns.lookup(host, { all: true }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("DNS lookup timeout")), DNS_TIMEOUT),
      ),
    ])) as { address: string; family: 4 | 6 }[];
    if (!Array.isArray(records) || records.length === 0) return false;

    for (const rec of records) {
      if (rec.family === 4 && isPrivateIPv4(rec.address)) return false;
      if (rec.family === 6 && isPrivateIPv6(rec.address)) return false;
    }

    return true;
  } catch {
    return false;
  }
};

/**
 * Normalizes addresses and extracts recipients for envelope.
 * Returns both normalized addresses (for Nodemailer) and plain emails (for envelope).
 * @private
 */
function processAddresses(value: EmailAddresses | undefined): {
  normalized: SendMailOptions["to"];
  recipients: string[];
} {
  if (!value) return { normalized: undefined, recipients: [] };

  const addresses = Array.isArray(value) ? value : [value];
  const normalized = [];
  const recipients: string[] = [];

  for (const addr of addresses) {
    if (typeof addr === "string") {
      const email = addr.trim();
      if (email) {
        normalized.push(email);
        recipients.push(email);
      }
    } else if (addr && typeof addr === "object" && addr.address) {
      const email = addr.address.trim();
      if (email) {
        // Keep name only if it exists and is not empty
        if (addr.name && String(addr.name).trim()) {
          normalized.push({ name: String(addr.name).trim(), address: email });
        } else {
          normalized.push(email);
        }
        recipients.push(email);
      }
    }
  }

  return {
    normalized: Array.isArray(value) ? normalized : normalized[0],
    recipients,
  };
}

/**
 * Prepares the body and attachments for the email, handling SSRF, normalization, and content types.
 * @private
 */
async function prepareBodyAndAttachments(
  params: sendEmail,
  debug: boolean,
): Promise<{
  text?: SendMailOptions["text"];
  html?: SendMailOptions["html"];
  attachments: Attachment[];
  alternatives?: SendMailOptions["alternatives"];
}> {
  // 1. SSRF Guard for remote attachments
  if (Array.isArray(params.attachments) && params.attachments.length > 0) {
    const isUrl = (val: unknown): val is string => {
      if (typeof val !== "string") return false;
      try {
        const url = new URL(val);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    };
    const remote = params.attachments
      .map((att) => att?.path as unknown)
      .filter(isUrl);
    if (remote.length > 0) {
      const safety = await Promise.all(
        remote.map(async (path) => {
          try {
            if (debug) console.info(`[DEBUG] Checking SSRF for ${path}`);
            return { path, ok: await isSafeRemoteUrl(path) };
          } catch (error) {
            console.error(`Error processing URL ${path}:`, error);
            return { path, ok: false };
          }
        }),
      );
      const blocked = safety.filter((r) => !r.ok);
      if (blocked.length > 0) {
        throw new Error(
          `Blocked attachment URL(s): ${blocked.map((f) => f.path).join(", ")}`,
        );
      }
    }
  }
  // 2. Start from caller-provided body and attachments without restructuring
  const attachments: Attachment[] = Array.isArray(params.attachments)
    ? (params.attachments as Attachment[])
    : [];

  // 3. Handle ICS calendar events by appending, not restructuring existing parts
  let alternatives;
  if (params.ics) {
    // Ensure alternatives array exists and append text/calendar
    alternatives = [];
    alternatives.push({
      contentType: "text/calendar; method=REQUEST; charset=UTF-8",
      content: params.ics,
      headers: {
        "Content-Class": "urn:content-classes:calendarmessage",
        "Content-Disposition": "inline",
        "Content-Transfer-Encoding": "base64",
      } as Record<string, string>,
    });

    // Also attach the ICS file for client compatibility
    attachments.push({
      filename: "event.ics",
      content: params.ics,
      contentType: 'application/ics; name="event.ics"',
      contentDisposition: "attachment",
      contentTransferEncoding: "base64",
      headers: {
        "Content-Class": "urn:content-classes:calendarmessage",
      } as Record<string, string>,
    });
  }

  // 4. Return body exactly as provided (service composes text/html/alternatives and related inline parts)
  return {
    text: params.text,
    html: params.html,
    attachments,
    alternatives,
  };
}

export const sendEmailProcessor = async (
  transporter: Transporter,
  params: sendEmail,
): Promise<string> => {
  try {
    sendEmailSchema.parse(params);
  } catch (error) {
    if (error instanceof ZodError) {
      const errorMessages = error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");
      throw new Error(`Email validation failed: ${errorMessages}`);
    }
    throw error;
  }

  const config = getEmailConfig();
  let resolvedMessageIdDomain: string | undefined;
  let finalMessageId: string | undefined;

  const debug = config.transporterOptions.debug || false;

  // Validate transporter instance; throw error if invalid
  if (!transporter || typeof transporter.sendMail !== "function") {
    throw new Error(
      "No valid transporter provided. A transporter is required to send emails.",
    );
  }

  const t: Transporter = transporter;

  try {
    const fromAddress = params.from || config.senderDetails?.from;
    const fromDomain = fromAddress?.split("@")[1];
    resolvedMessageIdDomain =
      config.transporterOptions?.messageIdDomain || fromDomain || undefined;

    const messageId =
      params.messageIdSeed ||
      `<${uuidv4()}@${resolvedMessageIdDomain || "localhost"}>`;
    finalMessageId = messageId;

    const displayName = params.fromAlias || config.senderDetails?.alias;
    const normalizedFrom = displayName
      ? `"${displayName}" <${fromAddress}>`
      : fromAddress;

    // --- 3. Prepare Headers ---
    const headers: Record<string, string> = {
      Date: new Date().toUTCString(),
      "Message-ID": messageId,
      ...(params.headers ? sanitizeHeaders(params.headers) : {}),
    };

    // --- 4. Prepare Body and Attachments ---
    if (debug) {
      const attachmentsForLogging = (params.attachments || []).map((att) => {
        let contentLog: string | undefined;
        if (att.content) {
          if (
            typeof att.content === "string" ||
            Buffer.isBuffer(att.content) ||
            att.content instanceof Uint8Array
          ) {
            const length = att.content.length || 0;
            const type = Buffer.isBuffer(att.content)
              ? "Buffer"
              : att.content instanceof Uint8Array
                ? "Uint8Array"
                : "string";
            contentLog = `[${type} of length ${length}]`;
          } else {
            contentLog = "[Stream]";
          }
        }
        return {
          filename: att.filename,
          contentType: att.contentType,
          cid: att.cid,
          path: att.path,
          content: contentLog,
        };
      });
      console.info(
        "[DEBUG] Processing attachments:",
        JSON.stringify(attachmentsForLogging, null, 2),
      );
    }
    const { text, html, attachments, alternatives } =
      await prepareBodyAndAttachments(params, debug);

    // --- 5. Build Envelope and Final Mail Options ---
    const { to, cc, bcc, replyTo } = params;
    const processedTo = processAddresses(to);
    const processedCc = processAddresses(cc);
    const processedBcc = processAddresses(bcc);
    const processedReplyTo = processAddresses(replyTo);

    const envelopeTo = [
      ...processedTo.recipients,
      ...processedCc.recipients,
      ...processedBcc.recipients,
    ];

    const mailOptions: SendMailOptions = {
      from: normalizedFrom,
      to: processedTo.normalized,
      cc: processedCc.normalized,
      bcc: processedBcc.normalized,
      replyTo: processedReplyTo.normalized,
      subject: sanitizeHeaderValue(params.subject || ""),
      text,
      html,
      attachments,
      alternatives,
      headers: sanitizeHeaders(headers),
      envelope: { from: fromAddress as string, to: envelopeTo },
    };

    const info = await t.sendMail(mailOptions);
    const accepted: string[] = info?.accepted ?? [];
    const rejected: string[] = info?.rejected ?? [];

    if (debug) {
      console.info("[SMTP] sendMail result:", {
        messageId: info.messageId,
        response: info?.response,
        envelope: info?.envelope,
        accepted,
        rejected,
      });
    }

    if (accepted.length === 0 || rejected.length > 0) {
      const debugInfo = debug
        ? ` envelope=${JSON.stringify(info.envelope ?? {})}`
        : "";
      throw new Error(
        `SMTP did not accept recipients. accepted=${accepted.join(",")} rejected=${rejected.join(",")} response=${info?.response || ""}${debugInfo}`,
      );
    }

    // Log Ethereal preview URL when available
    const previewUrl = nodemailer.getTestMessageUrl?.(info);
    if (previewUrl) {
      console.info("[SMTP] Preview URL:", previewUrl);
    }

    return info.messageId;
  } catch (error) {
    const toList = processAddresses(params.to).recipients;
    const ccList = processAddresses(params.cc).recipients;
    const bccList = processAddresses(params.bcc).recipients;

    const host = config.smtpHost || "unknown-host";
    const msgId = finalMessageId || params.messageIdSeed || "none";

    const recipSummary = debug
      ? `to=${toList.join(",")}, cc=${ccList.join(",")}, bcc=${bccList.join(",")}`
      : `to=${toList.length} recipient(s), cc=${ccList.length} recipient(s), bcc=${bccList.length} recipient(s)`;
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorMsg = `Failed to send email. SMTP host=${host}, Message-ID=${msgId}, ${recipSummary}. Error: ${errorMessage}`;
    console.error(errorMsg);
    const wrapped = new Error(errorMsg);
    wrapped.cause = error;
    throw wrapped;
  }
};
