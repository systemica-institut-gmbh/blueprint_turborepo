import type { SendMailOptions, Transporter } from "nodemailer";
import type { Attachment } from "nodemailer/lib/mailer";
import { getConfig } from "../configs";
import { createTransport } from "./createTransporter";
import { v4 as uuidv4 } from "uuid";
import { htmlToText } from "html-to-text";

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

  try {
    const messageId = params.messageId || `<${uuidv4()}@${messageIdDomain}>`;
    finalMessageId = messageId;

    const headers = {
      Date: new Date().toUTCString(),
      "Message-ID": messageId,
      ...(params.headers || {}),
    };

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

    // 🔥 Use only config value for 'from'
    const configFrom = emailConfig.emailFrom;
    const defaultFromParsed = parseAddress(configFrom);

    // 🟡 Get senderName from request or fallback to config's name
    const senderName = (params as any).senderName;
    const fromAddress = defaultFromParsed.address!;
    const displayName = senderName || defaultFromParsed.name;

    const normalizedFrom = displayName
      ? `"${displayName}" <${fromAddress}>`
      : fromAddress;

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
      params.alternatives = params.alternatives || [];
      params.alternatives.push({
        contentType: "text/calendar; method=REQUEST; charset=UTF-8",
        content: params.ics,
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

    const mailOptions: SendMailOptions = {
      from: normalizedFrom,
      to: envelopeTo,
      cc,
      bcc,
      replyTo,
      subject: params.subject,
      text: textPart,
      html: params.html,
      attachments,
      alternatives: params.alternatives,
      headers,
      envelope: { from: fromAddress, to: envelopeTo },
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
        `SMTP did not accept recipients. accepted=${accepted.join(",")} rejected=${rejected.join(",")} response=${(info as any)?.response || ""} envelope=${JSON.stringify((info as any)?.envelope ?? {})}`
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

    const errorMsg = `Failed to send email. SMTP host=${host}, Message-ID=${msgId}, to=${toList.join(",")}, cc=${ccList.join(",")}, bcc=${bccList.join(",")}. Error: ${String((error as any)?.message || error)}`;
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
  }),
  arg2?: SendMailOptions & {
    ics?: string | Buffer;
    headers?: Record<string, string>;
    senderName?: string;
  }
): Promise<string> => {
  if (arg2) {
    return sendEmailWithTransport(arg1 as Transporter, arg2);
  }
  return sendEmail(arg1 as any);
};
