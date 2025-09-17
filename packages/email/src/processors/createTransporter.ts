import { getConfig, setCustomBranding, clearCustomBranding } from "../configs";
import nodemailer from "nodemailer";
import { htmlToText } from "html-to-text";
import SMTPTransport from "nodemailer/lib/smtp-transport";
import type { BrandingData } from "../interfaces";

let transporter: nodemailer.Transporter | null = null;

export function resetTransporter(): void {
  transporter = null;
}

export const createTransport = (branding?: BrandingData | null): nodemailer.Transporter => {
  if (process.env.NODE_ENV === "test") {
    transporter = null;
  }

  if (!transporter) {
    if (branding && Object.keys(branding).length > 0) {
      setCustomBranding(branding);
    } else {
      clearCustomBranding();
    }

    const emailConfig = getConfig();
    const { emailHost: host, emailPort, emailUser: user, emailPassword: pass, emailFrom } = emailConfig;
    const port = Number(emailPort);

    if (!host || !port || !user || !pass) {
      throw new Error("Email configuration is not properly set.");
    }

    if (!emailFrom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailFrom.replace(/.*</, "").replace(/>.*$/, ""))) {
      throw new Error("Invalid from email address in configuration.");
    }

    const secure = emailConfig.secure ?? port === 465;
    const requireTLS = emailConfig.requireTLS;
    const enableDebug = process.env.SMTP_DEBUG?.toLowerCase() === "true";

    // Create base transport options that match the test expectations
    const transportOptions: SMTPTransport.Options & {
      pool?: boolean;
      maxConnections?: number;
      maxMessages?: number;
      rateDelta?: number;
      rateLimit?: number;
    } = {
      host,
      port,
      secure,
      auth: { user, pass },
      pool: Boolean(emailConfig.pool),
      maxConnections: emailConfig.maxConnections,
      maxMessages: emailConfig.maxMessages,
      rateDelta: emailConfig.rateDelta,
      rateLimit: emailConfig.rateLimit,
      connectionTimeout: emailConfig.connectionTimeout,
      greetingTimeout: emailConfig.greetingTimeout,
      socketTimeout: emailConfig.socketTimeout,
      requireTLS,
      tls: {
        minVersion: emailConfig.tlsMinVersion || "TLSv1.2",
        servername: host,
        rejectUnauthorized: emailConfig.rejectUnauthorized !== false,
      },
      logger: enableDebug,
      debug: enableDebug,
    };

    transporter = nodemailer.createTransport(transportOptions, { from: emailFrom });

    transporter.use("compile", (mail, callback) => {
      try {
        const data = mail.data as { html?: string; text?: string };
        if (data?.html && !data.text) {
          data.text = htmlToText(data.html, emailConfig.htmlToTextOptions || { wordwrap: 120 });
        }
      } catch (error) {
        if (enableDebug) {
          console.error("[SMTP] HTML-to-text conversion failed:", error);
        }
      }
      callback();
    });

    if (enableDebug) {
      const { emailPassword: _, ...safeConfig } = emailConfig;
      console.info("[SMTP] Transporter configured:", {
        ...transportOptions,
        auth: { user },
        emailFrom,
      });
    }
  }

  if (branding && Object.keys(branding).length > 0) {
    setCustomBranding(branding);
  } else {
    clearCustomBranding();
  }
  
  return transporter;
};

export async function verifyTransporter(): Promise<void> {
  const t = createTransport();
  await t.verify();
}
