import type { Transporter } from "nodemailer";
import { createTransport } from "../processors/createTransporter";
import { getEmailConfig } from "../configs/email";
import type { sendEmail as SendEmailPayload } from "../schemas/email";
import { sendEmailProcessor } from "../processors/sendEmail";

let cachedTransporter: Transporter | null = null;

// helper resolvers from config: env + validation

function getOrCreateTransporter(): Transporter {
  if (cachedTransporter) return cachedTransporter;
  const cfg = getEmailConfig();
  const smtp = {
    host: cfg.smtpHost,
    port: cfg.smtpPort,
    user: cfg.smtpUser,
    password: cfg.smtpPassword,
  } as any;
  const sender = cfg.senderDetails?.from
    ? ({ from: cfg.senderDetails.from, alias: cfg.senderDetails.alias } as any)
    : undefined;
  const transporterOptions = cfg.transporterOptions as any;
  cachedTransporter = createTransport({ smtp, transporterOptions, sender });
  return cachedTransporter;
}

export async function sendEmail(
  params: SendEmailPayload,
  transporter?: Transporter,
): Promise<string> {
  const t = transporter ? transporter : getOrCreateTransporter();
  return await sendEmailProcessor(t, params);
}
