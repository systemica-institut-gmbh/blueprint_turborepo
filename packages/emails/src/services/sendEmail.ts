import type { Transporter } from "nodemailer";
import { createTransport } from "../processors/createTransporter";
import { getEmailConfig } from "../configs/email";
import type { sendEmail as SendEmailPayload } from "../schemas/email";
import { sendEmailProcessor } from "../processors/sendEmail";
import type {
  smtpConfig,
  senderConfig,
  createTransporter,
} from "../schemas/email";

let cachedTransporter: Transporter | null = null;

// helper resolvers from config: env + validation

function getOrCreateTransporter(): Transporter {
  if (cachedTransporter) return cachedTransporter;
  const cfg = getEmailConfig();
  const smtp: smtpConfig = {
    host: cfg.smtpHost,
    port: cfg.smtpPort,
    user: cfg.smtpUser,
    password: cfg.smtpPassword,
  };
  const sender: senderConfig | undefined = cfg.senderDetails?.from
    ? { from: cfg.senderDetails.from, alias: cfg.senderDetails.alias }
    : undefined;
  const transporterOptions: createTransporter | undefined =
    cfg.transporterOptions;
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
