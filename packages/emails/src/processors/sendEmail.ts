import type { SendMailOptions, Transporter } from "nodemailer";
import type { Attachment } from "nodemailer/lib/mailer";
import { createTransport } from "./createTransporter";
import { v4 as uuidv4 } from "uuid";
import { promises as dns } from "dns";
import net from "net";
import { getConfig } from "../configs";
import type { smtpTemplate } from "../interfaces/email";

const sanitizeHeaderValue = (value: string): string => {
  if (typeof value !== 'string') return '';
  // Remove CR, LF, and NULL bytes to prevent header injection
  return value.replace(/[\r\n\0]/g, '').trim();
};

const sanitizeHeaders = (headers: Record<string, string> = {}): Record<string, string> => {
  const sanitized: Record<string, string> = {};
  
  for (const [key, value] of Object.entries(headers)) {
    if (key && typeof key === 'string' && value !== undefined && value !== null) {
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
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return false;
  const a = parts[0]!; const b = parts[1]!;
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
    const config = getConfig();
    const DNS_TIMEOUT = config.dnsTimeout || 5000;
    const records = await Promise.race([
      dns.lookup(host, { all: true }),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('DNS lookup timeout')), DNS_TIMEOUT)
      )
    ]) as { address: string; family: 4 | 6 }[];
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
 * Verifies the SMTP transporter connection if the feature is enabled.
 * @private
 */
async function verifySmtpConnection(transporter: Transporter, debug: boolean): Promise<void> {
  if (typeof transporter.verify === 'function') {
    try {
      await transporter.verify();
      if (debug) {
        console.log('[SMTP] Connection verified successfully');
      }
    } catch (error) {
      console.error('[SMTP] Connection verification failed:', error);
      throw new Error('SMTP connection verification failed');
    }
  }
}

/**
 * Safely extracts recipient email addresses from Nodemailer's address format.
 * @private
 */
function getRecipients(value: SendMailOptions['to']): string[] {
  if (!value) return [];
  const addresses = Array.isArray(value) ? value : [value];
  return addresses
    .map(addr => (typeof addr === 'string' ? addr.trim() : addr?.address?.trim()))
    .filter((addr): addr is string => !!addr);
}

type ExtendedSendMailOptions = SendMailOptions & {
  ics?: string | Buffer;
  headers?: Record<string, string>;
  senderName?: string;
  fromAlias?: string;
  fromAddress?: string;
  template?: smtpTemplate;
};

/**
 * Prepares the body and attachments for the email, handling SSRF, normalization, and content types.
 * @private
 */
async function prepareBodyAndAttachments(
  params: SendMailOptions & { ics?: string | Buffer },
  debug: boolean
): Promise<{
  text?: SendMailOptions['text'];
  html?: SendMailOptions['html'];
  attachments: Attachment[];
  alternatives?: SendMailOptions['alternatives'];
}> {
  // 1. SSRF Guard for remote attachments
  if (Array.isArray(params.attachments) && params.attachments.length > 0) {
    const isUrl = (val: unknown): val is string => {
      if (typeof val !== 'string') return false;
      try {
        const url = new URL(val);
        return url.protocol === 'http:' || url.protocol === 'https:';
      } catch { return false; }
    };
    const remote = (params.attachments as any[]).map(att => att?.path as unknown).filter(isUrl);
    if (remote.length > 0) {
      const safety = await Promise.all(
        remote.map(async (path) => {
          try {
            if (debug) console.log(`[DEBUG] Checking SSRF for ${path}`);
            return { path, ok: await isSafeRemoteUrl(path) };
          } catch (error) {
            console.error(`Error processing URL ${path}:`, error);
            return { path, ok: false };
          }
        })
      );
      const blocked = safety.filter((r) => !r.ok);
      if (blocked.length > 0) {
        throw new Error(`Blocked attachment URL(s): ${blocked.map((f) => f.path).join(", ")}`);
      }
    }
  }
  // 2. Start from caller-provided body and attachments without restructuring
  const attachments: Attachment[] = Array.isArray(params.attachments) ? (params.attachments as Attachment[]) : [];

  // 3. Handle ICS calendar events by appending, not restructuring existing parts
  if (params.ics) {
    // Ensure alternatives array exists and append text/calendar
    const alts: any[] = Array.isArray(params.alternatives) ? [...(params.alternatives as any[])] : [];
    alts.push({
      contentType: 'text/calendar; method=REQUEST; charset=UTF-8',
      content: params.ics,
      headers: {
        'Content-Class': 'urn:content-classes:calendarmessage',
        'Content-Disposition': 'inline',
        'Content-Transfer-Encoding': 'base64',
      } as Record<string, string>,
    });

    // Also attach the ICS file for client compatibility
    attachments.push({
      filename: 'event.ics',
      content: params.ics,
      contentType: 'application/ics; name="event.ics"',
      contentDisposition: 'attachment',
      contentTransferEncoding: 'base64',
      headers: { 'Content-Class': 'urn:content-classes:calendarmessage' } as Record<string, string>,
    } as any);

    // Replace params.alternatives with augmented list
    params.alternatives = alts as any;
  }

  // 4. Return body exactly as provided (service composes text/html/alternatives and related inline parts)
  return {
    text: params.text,
    html: params.html,
    attachments,
    alternatives: params.alternatives,
  };
}

export const sendEmailProcessor = async (
  transporter: Transporter,
  params: ExtendedSendMailOptions
): Promise<string> => {

  // Quick guard: require at least one recipient before proceeding
  if (!params.to && !params.cc && !params.bcc) {
    throw new Error("No recipients defined. Please provide at least one address in the 'to', 'cc', or 'bcc' fields.");
  }

  const config = getConfig();
  let resolvedMessageIdDomain: string | undefined;
  let finalMessageId: string | undefined;

  const debug = config.debug || false;
  const verifyOnSend = process.env.SMTP_VERIFY_ON_SEND === 'true';

  // Validate transporter instance; recreate if an invalid object was passed in
  const t: Transporter =
    transporter && typeof (transporter as any).sendMail === "function"
      ? transporter
      : createTransport();
  if (debug && t !== transporter) {
    console.warn("[SMTP] Provided transporter was invalid; created a new transporter instance");
  }

  if (verifyOnSend && typeof t.verify === 'function') {
    await verifySmtpConnection(t, debug);
  }

  try {
    // --- 2. Determine From Address & Message ID ---
    const parseAddress = (val?: string): { name?: string; address?: string } => {
      if (!val) return {};
      const match = val.match(/^(.*)<([^>]+)>\s*$/);
      if (match) return { name: (match[1] ?? "").trim().replace(/^"|"$/g, "") || undefined, address: (match[2] ?? "").trim() };
      return { address: val.trim() };
    };
    const configFrom = config.emailFrom;
    const defaultFromParsed = parseAddress(configFrom);
    const fromAddress = params.fromAddress || defaultFromParsed.address!;
    const fromDomain = fromAddress?.split("@")[1];
    resolvedMessageIdDomain = config.messageIdDomain || fromDomain || undefined;

    const messageId = params.messageId || `<${uuidv4()}@${resolvedMessageIdDomain || 'localhost'}>`;
    finalMessageId = messageId;

    const explicitAlias = params.fromAlias;
    const senderName = params.senderName;
    const displayName = explicitAlias || senderName || defaultFromParsed.name;
    const normalizedFrom = displayName ? `"${displayName}" <${fromAddress}>` : fromAddress;

    // --- 3. Prepare Headers ---
    const headers: Record<string, string> = {
      Date: new Date().toUTCString(),
      "Message-ID": messageId,
      ...(params.headers ? sanitizeHeaders(params.headers) : {}),
    };

    // --- 4. Prepare Body and Attachments ---
    if (debug) {
      const attachmentsForLogging = (params.attachments || []).map((att: Attachment) => {
        let contentLog: string | undefined;
        if (att.content) {
          if (typeof att.content === 'string' || Buffer.isBuffer(att.content)) {
            contentLog = `[${Buffer.isBuffer(att.content) ? 'Buffer' : 'string'} of length ${att.content.length}]`;
          } else {
            contentLog = '[Stream]';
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
      console.info('[DEBUG] Processing attachments:', JSON.stringify(attachmentsForLogging, null, 2));
    }
    const { text, html, attachments, alternatives } = await prepareBodyAndAttachments(params, debug);

    // --- 5. Build Envelope and Final Mail Options ---
    const { to, cc, bcc, replyTo } = params;
    const envelopeTo = [
      ...getRecipients(to),
      ...getRecipients(cc),
      ...getRecipients(bcc),
    ];

    // Prevent SMTP EENVELOPE errors by ensuring at least one resolved recipient
    if (envelopeTo.length === 0) {
      throw new Error("No recipients defined. Please provide at least one address in the 'to', 'cc', or 'bcc' fields.");
    }

    // Validate recipient count to prevent performance issues
    const MAX_RECIPIENTS = config.maxRecipients || 100;
    if (envelopeTo.length > MAX_RECIPIENTS) {
      throw new Error(`Too many recipients: ${envelopeTo.length} (max: ${MAX_RECIPIENTS})`);
    }

    const mailOptions: SendMailOptions = {
      from: normalizedFrom,
      to,
      cc,
      bcc,
      replyTo,
      subject: sanitizeHeaderValue(params.subject || ''),
      text,
      html,
      attachments,
      alternatives,
      headers: sanitizeHeaders(headers),
      envelope: { from: fromAddress, to: envelopeTo },
    };

    const info = await t.sendMail(mailOptions);
    const accepted: string[] = (info as any)?.accepted ?? [];
    const rejected: string[] = (info as any)?.rejected ?? [];

    if (debug) {
      console.info("[SMTP] sendMail result:", {
        messageId: info.messageId,
        response: (info as any)?.response,
        envelope: (info as any)?.envelope,
        accepted,
        rejected,
      });
    }

    if (accepted.length === 0 || rejected.length > 0) {
      const debugInfo = debug
        ? ` envelope=${JSON.stringify((info as any)?.envelope ?? {})}`
        : '';
      throw new Error(
        `SMTP did not accept recipients. accepted=${accepted.join(",")} rejected=${rejected.join(",")} response=${(info as any)?.response || ""}${debugInfo}`
      );
    }

    return info.messageId;
  } catch (error) {
    const toList = getRecipients(params.to);
    const ccList = getRecipients(params.cc);
    const bccList = getRecipients(params.bcc);

    const host = config.emailHost || "unknown-host";
    const msgId = finalMessageId || params.messageId || "none";

    const recipSummary = debug
      ? `to=${toList.join(",")}, cc=${ccList.join(",")}, bcc=${bccList.join(",")}`
      : `to=${toList.length} recipient(s), cc=${ccList.length} recipient(s), bcc=${bccList.length} recipient(s)`;
    const errorMsg = `Failed to send email. SMTP host=${host}, Message-ID=${msgId}, ${recipSummary}. Error: ${String((error as any)?.message || error)}`;
    console.error(errorMsg);
    // Preserve original error metadata (e.g., statusCode/code) so callers can classify transients
    const original: any = error;
    const wrapped = new Error(errorMsg);
    if (original && (original.statusCode != null || original.code != null)) {
      (wrapped as any).statusCode = original.statusCode ?? original.code;
      (wrapped as any).code = original.code ?? original.statusCode;
    }
    try {
      (wrapped as any).cause = original;
    } catch {}
    throw wrapped;
  }
};