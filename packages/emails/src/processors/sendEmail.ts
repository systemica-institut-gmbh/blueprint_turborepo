import type { SendMailOptions, Transporter } from "nodemailer";
import type { Attachment } from "nodemailer/lib/mailer";
import { createTransport } from "./createTransporter";
import { v4 as uuidv4 } from "uuid";
import { htmlToText } from "html-to-text";
import type { HtmlToTextOptions } from "html-to-text";
import { promises as dns } from "dns";
import net from "net";
import { getConfig } from "../configs";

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

// List of trusted domains that are allowed for remote file attachments
const TRUSTED_DOMAINS = [
  'civicus.org',
  // Add other trusted domains here as needed
];

const isSafeRemoteUrl = async (urlStr: string): Promise<boolean> => {
  try {
    const u = new URL(urlStr);
    
    // Require HTTPS
    if (u.protocol !== "https:") return false;
    
    const host = u.hostname;
    
    // Check if the domain is in the trusted domains list
    if (TRUSTED_DOMAINS.some(domain => host === domain || host.endsWith(`.${domain}`))) {
      return true;
    }
    
    // If it's an IP literal, validate directly
    const ipType = net.isIP(host);
    if (ipType === 4) return !isPrivateIPv4(host);
    if (ipType === 6) return !isPrivateIPv6(host);

    // For non-trusted domains, perform full SSRF checks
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
    fromAlias?: string;
    fromAddress?: string;
  }
): Promise<string> => {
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

  // Verify the connection configuration and authentication if SMTP_VERIFY_ON_SEND is true
  if (verifyOnSend && typeof t.verify === 'function') {
    try {
      await t.verify();
      if (debug) {
        console.log('[SMTP] Connection verified successfully');
      }
    } catch (error) {
      console.error('[SMTP] Connection verification failed:', error);
      throw new Error('SMTP connection verification failed');
    }
  }

  try {
    // Determine From address early to compute message-id domain if not provided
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

    const configFrom = config.emailFrom;
    const defaultFromParsed = parseAddress(configFrom);
    // Allow overriding the from address per request
    const fromAddress = (params as any).fromAddress || defaultFromParsed.address!;
    const fromDomain = fromAddress?.split("@")[1];
    resolvedMessageIdDomain = config.messageIdDomain || fromDomain || undefined;

    const messageId = params.messageId || `<${uuidv4()}@${resolvedMessageIdDomain || 'localhost'}>`;
    finalMessageId = messageId;

    const headers: Record<string, string> = {
      Date: new Date().toUTCString(),
      "Message-ID": messageId,
      ...(params.headers ? sanitizeHeaders(params.headers) : {}),
    };

    const sanitizedHeaders = sanitizeHeaders(headers);

    const { to, cc, bcc, replyTo } = params;

    // Determine display name (alias) with overrides
    const explicitAlias = (params as any).fromAlias;
    const senderName = (params as any).senderName;
    const displayName = explicitAlias || senderName || defaultFromParsed.name;

    const normalizedFrom = displayName
      ? `"${displayName}" <${fromAddress}>`
      : fromAddress;
      

    // Log all attachments for debugging
    if (debug) {
      console.info('[DEBUG] Processing attachments:', JSON.stringify(params.attachments, null, 2));
    }

    // SSRF guard: validate remote attachment URLs (HTTPS only + no private/loopback/link-local IPs)
    if (Array.isArray(params.attachments) && params.attachments.length > 0) {
      const isUrl = (val: unknown): val is string => {
        if (typeof val !== 'string') return false;
        try {
          const url = new URL(val);
          return url.protocol === 'http:' || url.protocol === 'https:';
        } catch {
          return false;
        }
      };
      
      const remote = (params.attachments as any[])
        .map((att, idx) => ({ 
          idx, 
          path: att?.path as unknown,
          filename: att?.filename || 'attachment'
        }))
        .filter((x) => {
          const isValid = isUrl(x.path);
          if (debug) {
            console.log(`[DEBUG] URL validation for ${x.path}: ${isValid ? 'VALID' : 'INVALID'}`);
          }
          return isValid;
        })
        .map((x) => {
          const result = {
            idx: x.idx,
            path: x.path as string,
            filename: x.filename as string
          };
          if (debug) {
            console.log(`[DEBUG] Processing remote attachment:`, JSON.stringify(result, null, 2));
          }
          return result;
        });

      if (remote.length > 0) {
        // TEMPORARY: Bypass SSRF check for testing
        if (debug) {
          console.log('[DEBUG] Bypassing SSRF check for testing');
        }
        
        // Original SSRF check is commented out for testing
      
        const safety = await Promise.all(
          remote.map(async (entry) => {
            try {
              const url = new URL(entry.path);
              const isTrusted = TRUSTED_DOMAINS.some(domain => 
                url.hostname === domain || url.hostname.endsWith(`.${domain}`)
              );
              
              if (isTrusted) {
                if (debug) console.log(`[DEBUG] Domain ${url.hostname} is in trusted list`);
                return { idx: entry.idx, path: entry.path, ok: true };
              }
              
              if (debug) console.log(`[DEBUG] Checking SSRF for ${entry.path}`);
              const isSafe = await isSafeRemoteUrl(entry.path);
              return { idx: entry.idx, path: entry.path, ok: isSafe };
            } catch (error) {
              console.error(`Error processing URL ${entry.path}:`, error);
              return { idx: entry.idx, path: entry.path, ok: false };
            }
          })
        );
        
        const blocked = safety.filter((r) => !r.ok);
        if (blocked.length > 0) {
          const detail = blocked.map((f) => f.path).join(", ");
          throw new Error(`Blocked attachment URL(s): ${detail}`);
        }
      
      }
    }

    // Normalize attachments and split inline vs regular
    const normalizedAttachments: Attachment[] = (params.attachments || []).map((att: any): Attachment => ({
      filename: att.filename,
      ...(att.content ? { content: att.content } : att.path ? { path: att.path } : {}),
      contentType: att.contentType,
      encoding: att.encoding,
      cid: att.cid,
      contentDisposition: att.contentDisposition as "inline" | "attachment" | undefined,
    }));
    const inlineAttachments = normalizedAttachments.filter(a => !!a.cid || a.contentDisposition === 'inline');
    const regularAttachments = normalizedAttachments.filter(a => !inlineAttachments.includes(a));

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
      regularAttachments.push({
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

    // Normalize html to a string for plain-text generation only when possible
    const htmlString =
      typeof params.html === 'string'
        ? params.html
        : (params.html && Buffer.isBuffer(params.html))
          ? params.html.toString('utf8')
          : undefined;

    const textPart =
      params.text ??
      (htmlString
        ? htmlToText(htmlString, { wordwrap: 120 })
        : undefined);

    // Build alternatives only if not already provided; otherwise pass-through existing alternatives
    const hasIncomingAlternatives = Array.isArray(params.alternatives) && params.alternatives.length > 0;
    const alternativesCanonical = hasIncomingAlternatives
      ? undefined
      : [
          ...(textPart ? [{ contentType: 'text/plain; charset=UTF-8', content: textPart }] : []),
          ...(params.html ? [{ contentType: 'text/html; charset=UTF-8', content: params.html, related: inlineAttachments.length ? inlineAttachments : undefined }] : []),
        ];

    const mailOptions: SendMailOptions = {
      from: normalizedFrom,
      to: envelopeTo,
      cc,
      bcc,
      replyTo,
      subject: sanitizeHeaderValue(params.subject || ''),
      text: hasIncomingAlternatives ? undefined : textPart,
      html: hasIncomingAlternatives ? undefined : params.html,
      attachments: hasIncomingAlternatives ? regularAttachments : normalizedAttachments,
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


    const info = await t.sendMail(mailOptions);
    const accepted = Array.isArray((info as any)?.accepted) ? (info as any).accepted : [];
    const rejected = Array.isArray((info as any)?.rejected) ? (info as any).rejected : [];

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
    const norm = (v: any): string[] => {
      if (!v) return [];
      const mapOne = (x: any) => (typeof x === "string" ? x : x?.address).trim?.() || String(x);
      return Array.isArray(v) ? v.map(mapOne).filter(Boolean) : [mapOne(v)];
    };
    const toList = norm(params.to);
    const ccList = norm((params as any).cc);
    const bccList = norm((params as any).bcc);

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
export const sendEmail = async (
  params: SendMailOptions & {
    ics?: string | Buffer;
    headers?: Record<string, string>;
    senderName?: string;
    fromAlias?: string;
    fromAddress?: string;
  }
): Promise<string> => {
  const config = getConfig();
  const transporter = createTransport();
  return sendEmailWithTransport(transporter, params);
};

export const sendEmailProcessor = async (
  arg1: Transporter | (SendMailOptions & {
    ics?: string | Buffer;
    headers?: Record<string, string>;
    senderName?: string;
    fromAlias?: string;
    fromAddress?: string;
  }) | { transporter: Transporter },
  arg2?: SendMailOptions & {
    ics?: string | Buffer;
    headers?: Record<string, string>;
    senderName?: string;
    fromAlias?: string;
    fromAddress?: string;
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

// Export the main function as default
export { sendEmail as default };
