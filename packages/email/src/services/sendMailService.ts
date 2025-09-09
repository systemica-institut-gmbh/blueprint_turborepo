import { renderEmailTemplate } from "../processors/renderEmailTemplate";
import { sendEmailProcessor } from "../processors/sendEmail";
import { createTransporter } from "../processors/transporter";
import { getBrandingForUser } from "./branding";
import type { SendEmailBody } from "../schemas/sendTemplate";

export async function sendMailWithAttachments(params: { userId?: string; body: SendEmailBody; defaultFrom?: string; senderName?: string }): Promise<string> {
  const { userId, body,  senderName } = params; 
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

  // Preflight: validate remote attachment URLs (http/https)
  const attachmentsAny = (body as any).attachments as Array<{ path?: unknown }> | undefined;
  if (debug) {
    console.info("[Email] Incoming attachments (raw):", Array.isArray(attachmentsAny) ? attachmentsAny.length : 0, Array.isArray(attachmentsAny) ? attachmentsAny.slice(0, 2) : []);
  }
  if (Array.isArray(attachmentsAny) && attachmentsAny.length > 0) {
    const isHttpUrl = (val: unknown): val is string => typeof val === "string" && /^(https?:)\/\//i.test(val);
    const remote: Array<{ idx: number; path: string }> = attachmentsAny
      .map((att: { path?: unknown }, idx: number) => ({ idx, path: att?.path as unknown }))
      .filter((x: { idx: number; path: unknown }) => isHttpUrl(x.path))
      .map((x: { idx: number; path: unknown }) => ({ idx: x.idx, path: x.path as string }));

    if (remote.length > 0) {
      const results = await Promise.all(
        remote.map(async (entry: { idx: number; path: string }) => {
          const { idx, path } = entry;
          try {
            let res = await fetch(path, { method: "HEAD", redirect: "follow" });
            if (res.status === 405 || res.status === 501) {
              res = await fetch(path, { method: "GET", redirect: "follow" });
            }
            return { idx, path, ok: res.ok, status: res.status };
          } catch (_e) {
            return { idx, path, ok: false, status: 0 };
          }
        })
      );

      const failures = results.filter((r: { ok: boolean }) => !r.ok);
      if (failures.length > 0) {
        const detail = failures.map((f: { path: string; status: number }) => `${f.path} (status ${f.status})`).join(", ");
        throw new Error(`Unreachable attachment URL(s): ${detail}`);
      }
    }
  }


  // Create transporter with user branding
  const transporter = createTransporter(userBranding || undefined);

  // Create dynamic defaultFrom with custom sender name if provided
  let dynamicDefaultFrom = body.from;
  if (senderName && body.from) {
    // Extract email address from defaultFrom (handle both formats: "name <email>" and "email")
    const emailMatch =  body.from?.match(/<([^>]+)>/) || [null, body.from];
    const emailAddress = emailMatch[1] || body.from;
    dynamicDefaultFrom = `"${senderName}" <${emailAddress}>`;
  }
  
  if (debug) {
    console.info("[Email] Dynamic sender info:", { senderName, dynamicDefaultFrom });
  }
 
  

 
  // Send email
  const mailParams = {
    to: body.to as any,
    // Use dynamic defaultFrom if available, otherwise use body.from or omit for transport default
    ...(dynamicDefaultFrom ? { from: dynamicDefaultFrom } : body.from ? { from: body.from as any } : {}),
    ...(body.cc ? { cc: (body as any).cc } : {}),
    ...(body.bcc ? { bcc: (body as any).bcc } : {}),
    ...(body.replyTo ? { replyTo: (body as any).replyTo } : {}),
    ...(body.from ? { from: (body as any).from } : {}),
    ...(body.senderName ? { senderName: (body as any).senderName } : {}),

    
    subject: body.subject,
    text,
    html,
    headers: body.headers,
    attachments: (body as any).attachments,
    ics: (body as any).ics,
    messageId: (body as any).messageIdSeed,
  } as any;

  if (debug) {
    const atts = (mailParams as any).attachments || [];
    console.info("[Email] mailParams.attachments:", Array.isArray(atts) ? atts.length : 0, Array.isArray(atts) ? atts.slice(0, 2) : []);
    console.info("[Email] Final mailParams.from:", mailParams.from);
  }

  const maxAttempts = 3;
  const baseDelayMs = 15000; // 15s initial backoff
  let attempt = 0;
  let lastError: any;
  while (attempt < maxAttempts) {
    try {
      const messageId = await sendEmailProcessor(transporter, mailParams);
      return messageId;
    } catch (err: any) {
      const msg = String(err?.message || err || "");
      const isRateLimited = /\b452\b|rate limit/i.test(msg);
      attempt++;
      if (!isRateLimited || attempt >= maxAttempts) {
        lastError = err;
        break;
      }
      const delay = baseDelayMs * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, delay));
      // reuse the same params (including messageId) for idempotency
    }
  }

  throw lastError || new Error("Failed to send email after retries");
}
