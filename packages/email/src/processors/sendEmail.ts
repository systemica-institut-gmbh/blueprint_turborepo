import type { SendMailOptions, Transporter } from "nodemailer";
import type { Attachment } from "nodemailer/lib/mailer";
import { getConfig } from "../configs";
import { createTransport } from "./createTransporter";
import { v4 as uuidv4 } from "uuid";
import { htmlToText } from "html-to-text";
import { promises as dns } from "dns";
import net from "net";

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
  // 10.0.0.0/8
  if (a === 10) return true;
  // 172.16.0.0/12
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.168.0.0/16
  if (a === 192 && b === 168) return true;
  // 127.0.0.0/8 loopback
  if (a === 127) return true;
  // 169.254.0.0/16 link-local
  if (a === 169 && b === 254) return true;
  return false;
};

const isPrivateIPv6 = (ip: string): boolean => {
  const v = ip.toLowerCase();
  // Loopback ::1
  if (v === "::1") return true;
  // Link-local fe80::/10
  if (v.startsWith("fe80:")) return true;
  // Unique local fc00::/7 (fc00::/8 or fd00::/8)
  if (v.startsWith("fc") || v.startsWith("fd")) return true;
  return false;
};

const isSafeRemoteUrl = async (urlStr: string): Promise<boolean> => {
  try {
    const u = new URL(urlStr);
    // Require HTTPS
    if (u.protocol !== "https:") return false;
    const host = u.hostname;
    // If it's an IP literal, validate directly
    const ipType = net.isIP(host);
    if (ipType === 4) return !isPrivateIPv4(host);
    if (ipType === 6) return !isPrivateIPv6(host);

    // Resolve host to IPs and ensure they are all public
    const records = await dns.lookup(host, { all: true });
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

export const sendEmailWithTransport = async (
  transporter: Transporter,
  params: SendMailOptions & {
    ics?: string | Buffer;
    headers?: Record<string, string>;
    senderName?: string;
  }
): Promise<string> => {
  const emailConfig = getConfig();
  const messageIdDomain = emailConfig.messageIdDomain || "psyscreen.de";
  let finalMessageId: string | undefined;

  const debug = String(process.env.SMTP_DEBUG || "").toLowerCase() === "true";

  // Validate transporter instance; recreate if an invalid object was passed in
  const t: Transporter =
    transporter && typeof (transporter as any).sendMail === "function"
      ? transporter
      : createTransport();
  if (debug && t !== transporter) {
    console.warn("[SMTP] Provided transporter was invalid; created a new transporter instance");
  }

  try {
    const messageId = params.messageId || `<${uuidv4()}@${messageIdDomain}>`;
    finalMessageId = messageId;

    const headers: Record<string, string> = {
      Date: new Date().toUTCString(),
      "Message-ID": messageId,
      ...(params.headers ? sanitizeHeaders(params.headers) : {}),
    };

    const sanitizedHeaders = sanitizeHeaders(headers);

    const { to, cc, bcc, replyTo } = params;

    const parseAddress = (val?: string): { name?: string; address?: string } => {
      if (!val) return {};
      const match = val.match(/^(.*)<([^>]+)>\s*$/);
      if (match) {
        const rawName = (match[1] ?? "").trim();
        const name = rawName.replace(/^"|"$/g, "") || undefined;
        const address = (match[2] ?? "").trim();
        return { name, address };
      }
      return { address: val.trim() };
    };

    // Use only config value for 'from'
    const configFrom = emailConfig.emailFrom;
    const defaultFromParsed = parseAddress(configFrom);

    // Get senderName from request or fallback to config's name
    const senderName = (params as any).senderName;
    const fromAddress = defaultFromParsed.address!;
    const displayName = senderName || defaultFromParsed.name;

    const normalizedFrom = displayName
      ? `"${displayName}" <${fromAddress}>`
      : fromAddress;

    // SSRF guard: validate remote attachment URLs (HTTPS only + no private/loopback/link-local IPs)
    if (Array.isArray(params.attachments) && params.attachments.length > 0) {
      const isUrl = (val: unknown): val is string => typeof val === "string" && /^https?:\/\//i.test(val);
      const remote = (params.attachments as any[])
        .map((att, idx) => ({ idx, path: att?.path as unknown }))
        .filter((x) => isUrl(x.path))
        .map((x) => ({ idx: x.idx, path: x.path as string }));

      if (remote.length > 0) {
        const safety = await Promise.all(
          remote.map(async (entry) => ({ idx: entry.idx, path: entry.path, ok: await isSafeRemoteUrl(entry.path) }))
        );
        const blocked = safety.filter((r) => !r.ok);
        if (blocked.length > 0) {
          const detail = blocked.map((f) => f.path).join(", ");
          throw new Error(`Blocked attachment URL(s): ${detail}`);
        }
      }
    }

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

    if (params.ics) {
      const icsContent = params.ics;
      const icsFilename = 'event.ics';
      
      // Add ICS as an alternative part (for calendar clients)
      params.alternatives = params.alternatives || [];
      params.alternatives.push({
        contentType: 'text/calendar; method=REQUEST; charset=UTF-8',
        content: icsContent,
        headers: {
          'Content-Class': 'urn:content-classes:calendarmessage',
          'Content-Disposition': 'inline',
          'Content-Transfer-Encoding': 'base64',
        } as Record<string, string>
      });

      // Add ICS as an attachment (for clients that need to download the .ics file)
      attachments.push({
        filename: icsFilename,
        content: icsContent,
        contentType: 'application/ics; name="event.ics"',
        contentDisposition: 'attachment',
        contentTransferEncoding: 'base64',
        headers: {
          'Content-Class': 'urn:content-classes:calendarmessage',
        } as Record<string, string>
      });
    }

    const addressToArray = (value: SendMailOptions["to"]): string[] => {
      if (!value) return [];
      const mapOne = (v: any): string => (typeof v === "string" ? v : v?.address) as string;
      if (Array.isArray(value)) return value.map(mapOne).filter(Boolean) as string[];
      return [mapOne(value)];
    };

    const envelopeTo = [
      ...addressToArray(to),
      ...addressToArray(cc as any),
      ...addressToArray(bcc as any),
    ].filter(Boolean);

    const textPart =
      params.text ??
      (params.html
        ? htmlToText(params.html, (emailConfig as any).htmlToTextOptions || { wordwrap: 120 })
        : undefined);

    // Build canonical multipart/alternative when any alternative is present
    const hasIncomingAlternatives = Array.isArray(params.alternatives) && params.alternatives.length > 0;
    const alternativesCanonical = hasIncomingAlternatives
      ? [
          // Order matters: text/plain first, then text/html, then any additional alternatives
          ...(textPart ? [{ contentType: 'text/plain; charset=UTF-8', content: textPart }] : []),
          ...(params.html ? [{ contentType: 'text/html; charset=UTF-8', content: params.html }] : []),
          ...((params.alternatives as any[]) || [])
        ]
      : undefined;

    const mailOptions: SendMailOptions = {
      from: normalizedFrom,
      to: envelopeTo,
      cc,
      bcc,
      replyTo,
      subject: sanitizeHeaderValue(params.subject || ''),
      // If alternatives are present, move text/html into the alternatives array for canonical multipart/alternative
      text: hasIncomingAlternatives ? undefined : textPart,
      html: hasIncomingAlternatives ? undefined : params.html,
      attachments,
      alternatives: alternativesCanonical
        ? alternativesCanonical.map((alt: any) => ({
            ...alt,
            headers: alt.headers ? sanitizeHeaders(alt.headers as Record<string, string>) : undefined,
          }))
        : params.alternatives?.map(alt => ({
            ...alt,
            headers: alt.headers ? sanitizeHeaders(alt.headers as Record<string, string>) : undefined,
          })),
      headers: sanitizedHeaders,
      envelope: { from: fromAddress, to: envelopeTo },
    };

    if (String(process.env.SMTP_VERIFY_ON_SEND || "").toLowerCase() === "true") {
      await t.verify();
    }

    const info = await t.sendMail(mailOptions);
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
      const debugInfo = String(process.env.SMTP_DEBUG || "").toLowerCase() === "true"
        ? ` envelope=${JSON.stringify((info as any)?.envelope ?? {})}`
        : '';
      throw new Error(
        `SMTP did not accept recipients. accepted=${accepted.join(",")} rejected=${rejected.join(",")} response=${(info as any)?.response || ""}${debugInfo}`
      );
    }

    return info.messageId;
  } catch (error) {
    const norm = (v: any): string[] => {
      if (!v) return [];
      const mapOne = (x: any) => (typeof x === "string" ? x : x?.address).trim?.() || String(x);
      return Array.isArray(v) ? v.map(mapOne).filter(Boolean) : [mapOne(v)];
    };
    const toList = norm(params.to);
    const ccList = norm((params as any).cc);
    const bccList = norm((params as any).bcc);

    const host = emailConfig.emailHost || "unknown-host";
    const msgId = finalMessageId || params.messageId || "none";

    const debug = String(process.env.SMTP_DEBUG || "").toLowerCase() === "true";
    const recipSummary = debug
      ? `to=${toList.join(",")}, cc=${ccList.join(",")}, bcc=${bccList.join(",")}`
      : `to=${toList.length} recipient(s), cc=${ccList.length} recipient(s), bcc=${bccList.length} recipient(s)`;
    const errorMsg = `Failed to send email. SMTP host=${host}, Message-ID=${msgId}, ${recipSummary}. Error: ${String((error as any)?.message || error)}`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }
};

export const sendEmail = async (
  params: SendMailOptions & {
    ics?: string | Buffer;
    headers?: Record<string, string>;
    senderName?: string;
  }
): Promise<string> => {
  const transporter = createTransport();
  return sendEmailWithTransport(transporter, params);
};

export const sendEmailProcessor = async (
  arg1: Transporter | (SendMailOptions & {
    ics?: string | Buffer;
    headers?: Record<string, string>;
    senderName?: string;
  }) | { transporter: Transporter },
  arg2?: SendMailOptions & {
    ics?: string | Buffer;
    headers?: Record<string, string>;
    senderName?: string;
  }
): Promise<string> => {
  if (arg2) {
    // Two-argument form: (transporterOrWrapper, options)
    const transporterOrWrapper = arg1 as any;
    const transporter: Transporter = transporterOrWrapper?.transporter || (transporterOrWrapper as Transporter);
    const sanitizedOptions = {
      ...arg2,
      headers: arg2.headers ? sanitizeHeaders(arg2.headers) : undefined
    };
    return sendEmailWithTransport(transporter, sanitizedOptions);
  }
  
  // Single argument form: (options)
  const options = arg1 as SendMailOptions & {
    ics?: string | Buffer;
    headers?: Record<string, string>;
    senderName?: string;
  };
  
  const sanitizedOptions = {
    ...options,
    headers: options.headers ? sanitizeHeaders(options.headers) : undefined
  };
  
  return sendEmail(sanitizedOptions);
};
