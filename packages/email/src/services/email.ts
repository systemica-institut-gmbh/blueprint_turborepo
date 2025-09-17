import { renderEmailTemplate } from "../processors/renderEmailTemplate";
import { sendEmailProcessor } from "../processors/sendEmail";
import { createTransport } from "../processors/createTransporter";
import { getBrandingForUser } from "./branding";
import type { SendEmailBody } from "../schemas/sendTemplate";

// Header sanitization helpers (prevent header injection)
const CRLF_RE = /\r|\n/g;
const PERCENT_CRLF_RE = /%0d|%0a/gi;
const HEADER_NAME_RE = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/; // RFC 7230 token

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

export async function sendMailWithAttachments(params: { userId?: string; body: SendEmailBody; defaultFrom?: string; senderName?: string }): Promise<string> {
  const { userId, body, senderName } = params;
  const debug = String(process.env.SMTP_DEBUG || "").toLowerCase() === "true";

  // Fetch branding for the user
  const userBranding = await getBrandingForUser(userId);

  // Build html/text, optionally rendering template
  let html: string | undefined = body.html;
  let text: string | undefined = body.text;

  if (body.template) {
    const rendered = await renderEmailTemplate(
      {
        contentFileName: body.template.contentFileName,
        baseData: body.template.baseData,
        contentData: body.template.contentData,
        greetingsData: body.template.greetingsData,
      } as any,
      { brandingOverrides: userBranding || undefined }
    );
    html = rendered.html;
    text = rendered.text;

    // If template provided inline assets, attach them with deterministic CIDs
    const seed = (body as any).messageIdSeed || "inline";
    if (Array.isArray((rendered as any).inline) && (rendered as any).inline.length > 0) {
      const inlineList = (rendered as any).inline as Array<{
        cid?: string; filename: string; content: string | Buffer; contentType: string
      }>;
      const inlineAttachments = inlineList.map((item, idx) => ({
        filename: item.filename,
        content: item.content,
        contentType: (item as any).contentType,
        cid: item.cid || `${String(seed)}-${idx}`,
        contentDisposition: "inline" as const,
      }));
      const existing = ((body as any).attachments as any[]) || [];
      (body as any).attachments = [...existing, ...inlineAttachments];
      if (debug) {
        console.info("[Email] inline attachments appended:", inlineAttachments.length);
      }
    }
  }

  // Preflight: validate remote attachment URLs (HTTPS only) and log incoming attachments in debug
  const attachmentsAny = (body as any).attachments as Array<{ path?: unknown }> | undefined;
  if (debug) {
    const count = Array.isArray(attachmentsAny) ? attachmentsAny.length : 0;
    console.info("[Email] Incoming attachments", count);
  }
  if (Array.isArray(attachmentsAny) && attachmentsAny.length > 0) {
    const isHttpsUrl = (val: unknown): val is string => typeof val === "string" && /^https:\/\//i.test(val);
    const remote: Array<{ idx: number; path: string }> = attachmentsAny
      .map((att: { path?: unknown }, idx: number) => ({ idx, path: att?.path as unknown }))
      .filter((x: { idx: number; path: unknown }) => isHttpsUrl(x.path))
      .map((x: { idx: number; path: unknown }) => ({ idx: x.idx, path: x.path as string }));

    if (remote.length > 0) {
      const results = await Promise.all(
        remote.map(async (entry: { idx: number; path: string }) => {
          const { path } = entry;
          try {
            // Try HEAD first
            let res = await fetch(path, { method: "HEAD", redirect: "follow" } as any);
            // If HEAD not allowed, retry with GET
            if (res && (res as any).status === 405) {
              res = await fetch(path, { method: "GET", redirect: "follow" } as any);
            }
            const ok = (res as any)?.ok === true;
            const status = Number((res as any)?.status ?? 0);
            return { path, ok, status };
          } catch (_e) {
            return { path, ok: false, status: 0 };
          }
        })
      );

      const failures = results.filter(r => !r.ok);
      if (failures.length > 0) {
        const detail = failures.map(f => `${f.path} (status ${f.status})`).join(", ");
        throw new Error(`Unreachable attachment URL(s): ${detail}`);
      }
    }
  }

  // Create transporter with user branding
  const transporter = createTransport(userBranding || undefined);

  // Send email
  const mailParams = {
    to: body.to as any,
    ...(body.cc ? { cc: (body as any).cc } : {}),
    ...(body.bcc ? { bcc: (body as any).bcc } : {}),
    ...(body.replyTo ? { replyTo: (body as any).replyTo } : {}),
    ...(body.senderName ? { senderName: (body as any).senderName } : {}),

    subject: body.subject,
    text,
    html,
    headers: sanitizeHeaders(body.headers),
    attachments: (body as any).attachments,
    ics: (body as any).ics,
    messageId: (body as any).messageIdSeed,
  } as any;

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
      return messageId;
    } catch (err: any) {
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

  if (debug && lastError) {
    console.error('[Email] Final error after retries:', lastError);
  }
  throw lastError || new Error("Failed to send email after retries");
}
