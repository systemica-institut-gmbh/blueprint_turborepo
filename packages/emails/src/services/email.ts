import { renderEmailTemplateProcessor } from "../processors/renderEmailTemplate";
import { sendEmailProcessor } from "../processors/sendEmail";
import { createTransport } from "../processors/createTransporter";
import { getBrandingForUser } from "./branding";
import type { sendEmailBody } from "../schemas/email";
import type { Attachment } from "nodemailer/lib/mailer";
import { getConfig } from "../configs";

// Header sanitization helpers (prevent header injection)
const CRLF_RE = /\r|\n/g;
const PERCENT_CRLF_RE = /%0d|%0a/gi;
const HEADER_NAME_RE = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/; // RFC 7230 token

// File download security limits
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

const sanitizeHeaderValue = (val: unknown): string | undefined => {
  if (val == null) return undefined;
  const asString = Array.isArray(val) ? val.join(", ") : String(val);
  const cleaned = asString.replace(CRLF_RE, " ").replace(PERCENT_CRLF_RE, " ").trim();
  return cleaned.length > 998 ? cleaned.slice(0, 998) : cleaned;
};

const sanitizeHeaders = (input: unknown): Record<string, string> | undefined => {
  if (!input || typeof input !== "object") return undefined;
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(input as Record<string, unknown>)) {
    if (!HEADER_NAME_RE.test(name)) continue;
    const v = sanitizeHeaderValue(value);
    if (v) out[name] = v;
  }
  return Object.keys(out).length ? out : undefined;
};

interface SendMailWithAttachmentsParams {
  userId?: string;
  body: sendEmailBody;
  defaultFrom?: string;
}

interface SendMailResult {
  status: number;
  messageId: string;
  success: boolean;
  message?: string;
  inline?: Array<{ filename: string; contentId: string; contentType?: string }>;
}

export async function sendMailWithAttachments(params: SendMailWithAttachmentsParams): Promise<SendMailResult> {
  const { userId, body } = params;
  const debug = String(process.env.SMTP_DEBUG || "").toLowerCase() === "true";

  // Fetch branding for the user
  const brandingResponse = await getBrandingForUser(userId);
  const userBranding =brandingResponse.branding
 
  // Build html/text, optionally rendering template
  let html: string | undefined = body.html;
  let text: string | undefined = body.text;

  let renderedInline: Array<{ filename: string; contentId: string; contentType?: string }> | undefined;
  if (body.template) {
    // Determine domain to use for deterministic CIDs: prefer fromAddress domain, then configured messageIdDomain
    const cfg = getConfig();
    const fromDomain = (body as any).fromAddress?.split?.("@")[1];
    const messageIdDomain = fromDomain || cfg.messageIdDomain;

    const rendered = await renderEmailTemplateProcessor(
      {
        contentFileName: body.template.contentFileName,
        baseData: { emailSubject: body.subject, ...(body.template.baseData || {}) },
        contentData: body.template.contentData,
        greetingsData: body.template.greetingsData,
      } as any,
      {
        brandingOverrides: userBranding || undefined,
        messageIdSeed: body.messageIdSeed,
        messageIdDomain,
        // Allow disabling template cache in development for live edits
        disableTemplateCache: String(process.env.EMAIL_TEMPLATE_CACHE_DISABLE || '').toLowerCase() === 'true',
      }
    );
    html = rendered.html;
    text = rendered.text;
    // Map deterministic inline content IDs onto sender-provided attachments by filename
    if (Array.isArray((rendered as any).inline) && (rendered as any).inline.length > 0) {
      const inlineList = (rendered as any).inline as Array<{ filename: string; contentId: string; contentType?: string }>;
      renderedInline = inlineList;
      const mapByFilename = new Map<string, string>(inlineList.map(i => [i.filename, i.contentId]));
      if (Array.isArray((body as any).attachments)) {
        (body as any).attachments = (body as any).attachments.map((att: any) => {
          // Back-compat: map contentId/content-id to Nodemailer 'cid'
          if (!att.cid) {
            att.cid = att.contentId || att['content-id'] || att['Content-ID'] || att['Content-Id'] || att['content-ID'];
          }
          // Derive key: prefer explicit filename; else try to extract from path
          const name = att?.filename || (typeof att?.path === 'string' ? (att.path.split('?')[0].split('#')[0].split('/').pop() || '') : '');
          if (name && !att.cid && mapByFilename.has(name)) {
            att.cid = mapByFilename.get(name);
            att.contentDisposition = att.contentDisposition || 'inline';
          }
          return att;
        });
      }
    }
  }

  // Helper function to download file content from URL
  const downloadFile = async (url: string): Promise<{ content: Buffer; contentType: string }> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    try {
      const response = await fetch(url, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      // const buffer = Buffer.from(await response.arrayBuffer());
      
      const contentLength = response.headers.get('content-length');
      if (contentLength && parseInt(contentLength) > MAX_FILE_SIZE) {
        throw new Error(`File too large: ${contentLength} bytes (max: ${MAX_FILE_SIZE})`);
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length > MAX_FILE_SIZE) {
        throw new Error(`Downloaded file exceeds size limit: ${buffer.length} bytes`);
      }
      const contentType = response.headers.get('content-type') || 'application/octet-stream';

      return { content: buffer, contentType };
    } finally {
      clearTimeout(timeoutId);
    }
  };

  // Process attachments - download remote files and convert to inline content
  const attachmentsAny = (body as any).attachments as Array<{
    path?: string;
    filename: string;
    contentType?: string;
    contentDisposition?: string;
    content?: Buffer | string;
  }> | undefined;

  const skipUrlValidation = process.env.EMAIL_SKIP_URL_VALIDATION === 'true';

  if (debug) {
    const count = Array.isArray(attachmentsAny) ? attachmentsAny.length : 0;
    console.info(`[Email] Processing ${count} attachments, URL validation ${skipUrlValidation ? 'disabled' : 'enabled'}`);
  }

  if (!skipUrlValidation && Array.isArray(attachmentsAny) && attachmentsAny.length > 0) {
    const isHttpsUrl = (val: unknown): val is string => typeof val === "string" && /^https?:\/\//i.test(val);
    interface RemoteAttachment {
      idx: number;
      path: string;
      originalPath: string;
    }
    const remote: RemoteAttachment[] = attachmentsAny
      .map((att: { path?: unknown }, idx: number) => ({ idx, path: att?.path as unknown }))
      .filter((x: { idx: number; path: unknown }) => isHttpsUrl(x.path))
      .map((x: { idx: number; path: unknown }) => ({
        idx: x.idx,
        path: (x.path as string).trim(),
        originalPath: x.path as string
      }));

    if (remote.length > 0) {
      if (debug) {
        console.info(`[Email] Validating ${remote.length} remote attachment URLs`);
      }

      const results = await Promise.all(
        remote.map(async (entry: { idx: number; path: string, originalPath: string }) => {
          const { path, originalPath } = entry;
          try {
            // Add a timeout to the fetch request
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

            try {
              // Try HEAD first
              let res = await fetch(path, {
                method: "HEAD",
                redirect: "follow",
                signal: controller.signal
              });

              clearTimeout(timeoutId);

              // If HEAD not allowed, retry with GET
              if (res.status === 405) {
                const getController = new AbortController();
                const getTimeoutId = setTimeout(() => getController.abort(), 10000);

                try {
                  res = await fetch(path, {
                    method: "GET",
                    redirect: "follow",
                    signal: getController.signal
                  });
                } finally {
                  clearTimeout(getTimeoutId);
                }
              }

              const ok = res.ok;
              return {
                path: originalPath,
                ok,
                status: res.status,
                message: ok ? 'OK' : `HTTP ${res.status} ${res.statusText}`.trim()
              };
            } catch (error) {
              clearTimeout(timeoutId);
              throw error;
            }
          } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            return {
              path: originalPath,
              ok: false,
              status: 0,
              message: message
            };
          }
        })
      );

      const failures = results.filter(r => !r.ok);
      if (failures.length > 0) {
        const detail = failures.map(f => `"${f.path}" - ${f.message || `HTTP ${f.status}`}`).join("\n  - ");
        const error = new Error(`One or more attachment URLs could not be accessed. Please check the following URLs and try again.\n\n${detail}\n\nTo skip URL validation, set EMAIL_SKIP_URL_VALIDATION=true in your environment.`);
        error.name = 'AttachmentValidationError';
        throw error;
      }
    }
  }

  // Process attachments - download remote files in parallel
  if (Array.isArray(attachmentsAny) && attachmentsAny.length > 0) {
    const tasks: Promise<void>[] = [];
    for (let i = 0; i < attachmentsAny.length; i++) {
      const attachment = attachmentsAny[i];
      if (!attachment) continue;
      const attachmentPath = attachment.path;
      if (typeof attachmentPath === 'string' && (attachmentPath.startsWith('http://') || attachmentPath.startsWith('https://'))) {
        tasks.push((async () => {
          try {
            const { content, contentType } = await downloadFile(attachmentPath);
            // Replace URL with actual content
            attachment.content = content;
            attachment.contentType = attachment.contentType || contentType;
            delete (attachment as any).path; // Remove path since we're using content directly

            if (debug) {
              const filename = attachment.filename || 'unnamed';
              console.info(`[Email] Downloaded attachment: ${filename} (${content.length} bytes)`);
            }
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            const path = attachmentPath || 'unknown path';
            console.error(`[Email] Failed to download attachment from ${path}:`, error);
            throw new Error(`Failed to download attachment from ${path}: ${errorMessage}`);
          }
        })());
      }
    }

    if (tasks.length > 0) {
      await Promise.all(tasks);
    }
  }

  // Create transporter with user branding
  const transporter = createTransport();

  // Normalize attachments
  const normalizedAttachments: Attachment[] = ((body as any).attachments || []).map((att: any): Attachment => ({
    filename: att.filename,
    ...(att.content ? { content: att.content } : att.path ? { path: att.path } : {}),
    contentType: att.contentType,
    encoding: att.encoding,
    // Ensure Nodemailer sees the Content-ID via 'cid'
    cid: att.cid || att.contentId || att['content-id'] || att['Content-ID'] || att['Content-Id'] || att['content-ID'],
    contentDisposition: att.contentDisposition as "inline" | "attachment" | undefined,
  }));

  // Separate inline vs regular attachments for proper MIME structuring
  const inlineAttachments = normalizedAttachments.filter(a => !!a.cid || a.contentDisposition === 'inline');
  const regularAttachments = normalizedAttachments.filter(a => !inlineAttachments.includes(a));

  // Prepare email parameters with proper typing
  const mailParams = {
    to: body.to,
    cc: body.cc,
    bcc: body.bcc,
    replyTo: body.replyTo,
    senderName: (body as any).senderName,
    fromAlias: (body as any).fromAlias,
    fromAddress: (body as any).fromAddress,
    subject: body.subject,
    text,
    html,
    headers: sanitizeHeaders(body.headers),
    attachments: regularAttachments,
    ics: body.ics,
    // messageId is generated by the SMTP layer; messageIdSeed is only for deterministic CIDs
    alternatives: [
      ...(text ? [{ contentType: 'text/plain; charset=UTF-8', content: text }] : []),
      ...(html ? [{ contentType: 'text/html; charset=UTF-8', content: html, related: inlineAttachments }] : []),
    ],
  };

  if (debug) {
    const atts = (mailParams as any).attachments || [];
    console.info("[Email] mailParams.attachments:", Array.isArray(atts) ? atts.length : 0, Array.isArray(atts) ? atts.slice(0, 2) : []);
    console.info("[Email] Final mailParams.from:", (mailParams as any).from);
  }

  const maxAttempts = 3;
  const baseDelayMs = 15000;
  let attempt = 0;
  let lastError: any;

  const isTransientError = (error: any): boolean => {
    const msg = String(error?.message || error || "");
    const httpTransient = [408, 420, 425, 429, 444, 449, 451, 497, 498, 499];
    const smtpTransient = [421, 450, 451, 452];

    const hasHttpTransient = httpTransient.some(code => new RegExp(`\\b${code}\\b`).test(msg));
    const hasSmtpTransient = smtpTransient.some(code => new RegExp(`\\b${code}\\b`).test(msg));
    const hasEnhancedSmtpTransient = /\b4\.\d\.\d\b/.test(msg);

    const isRateLimited = /\b(rate[\s-]?limit|quota|throttl|too many requests|try again|temporar|busy|overload|retry)\b/i.test(msg);

    const rawStatus = error?.statusCode ?? error?.code;
    const numericStatus = Number(rawStatus);
    const isTransientStatus = Number.isFinite(numericStatus) && (
      httpTransient.includes(numericStatus) ||
      smtpTransient.includes(numericStatus) ||
      (numericStatus >= 500 && numericStatus < 600)
    );

    return hasHttpTransient || hasSmtpTransient || hasEnhancedSmtpTransient || isRateLimited || isTransientStatus;
  };

  while (attempt < maxAttempts) {
    try {
      const messageId = await sendEmailProcessor(transporter, mailParams);
      return {
        status: 200,
        messageId,
        success: true,
        message: 'Email sent successfully',
        inline: renderedInline,
      };
    } catch (err: unknown) {
      const isTransient = isTransientError(err);
      attempt++;

      if (debug) {
        console.warn(`[Email] Attempt ${attempt}/${maxAttempts} failed. ` +
          `Transient: ${isTransient}. Error:`, err);
      }

      if (!isTransient || attempt >= maxAttempts) {
        lastError = err;
        break;
      }

      const delay = baseDelayMs * Math.pow(2, attempt - 1);
      if (debug) {
        console.log(`[Email] Retrying in ${delay}ms...`);
      }
      await new Promise((r) => setTimeout(r, delay));
    }
  }

  const errorMessage = lastError instanceof Error ? lastError.message : 'Unknown error occurred';
  
  if (debug) {
    console.error('[Email] Final error after retries:', lastError);
  }
  
  return {
    status: 500,
    messageId: '',
    success: false,
    message: `Failed to send email: ${errorMessage}`
  };
  
}

