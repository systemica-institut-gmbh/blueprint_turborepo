import { getConfig, setCustomBranding, clearCustomBranding } from "../configs";
import nodemailer from "nodemailer";
import { htmlToText } from "html-to-text";
import SMTPTransport from "nodemailer/lib/smtp-transport";
import type { BrandingData } from "../interfaces";

let transporter: nodemailer.Transporter | null = null;

/**
 * Returns a nodemailer transporter instance, creating one if it doesn't already exist.
 * Per-process singleton: each worker/process will have its own pool.
 * @returns {nodemailer.Transporter} - The nodemailer transporter instance.
 * @throws {Error} - Throws an error if email configuration is not properly set.
 */
export const createTransporter = (branding?: BrandingData | null): nodemailer.Transporter => {
  if (!transporter) {
    // Apply branding context if provided; this affects config-derived values
    if (branding && Object.keys(branding).length > 0) {
      setCustomBranding(branding as Record<string, any>);
    } else {
      clearCustomBranding();
    }

    const emailConfig = getConfig();

    const host = emailConfig.emailHost;
    const port = Number(emailConfig.emailPort);
    const user = emailConfig.emailUser;
    const pass = emailConfig.emailPassword;
    const defaultFrom = emailConfig.defaultFrom;

    if (!host || !port || !user || !pass) {
      throw new Error(
        "Email configuration is not properly set. Please check your email configuration."
      );
    }

    // Validate defaultFrom format (basic regex for email)
    if (!defaultFrom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(defaultFrom.replace(/.*</, "").replace(/>.*$/, ""))) {
      throw new Error("Invalid defaultFrom email address in configuration.");
    }

    const secure = typeof emailConfig.secure === "boolean" ? emailConfig.secure : port === 465;
    const requireTLS = typeof emailConfig.requireTLS === "boolean" ? emailConfig.requireTLS : undefined;
    const enableDebug = String(process.env.SMTP_DEBUG || "").toLowerCase() === "true";

    const transportOptionsAny: any = {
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
        servername: host, // SNI
        rejectUnauthorized: emailConfig.rejectUnauthorized !== false,
      },
      logger: enableDebug,
      debug: enableDebug,
    };

    transporter = nodemailer.createTransport(
      transportOptionsAny as SMTPTransport.Options,
      {
        from: defaultFrom,
      }
    );

    // Compile-stage plugin: ensure TEXT part from HTML if missing
    transporter.use("compile", (mail, _callback: any) => {
      try {
        const data = mail.data as any;
        if (data && data.html && !data.text) {
          data.text = htmlToText(String(data.html), emailConfig.htmlToTextOptions || { wordwrap: 120 });
        }
      } catch (error) {
        if (enableDebug) {
          console.error("[SMTP] HTML-to-text conversion failed:", error);
        }
      }
      _callback();
    });

    if (enableDebug) {
      try {
        const safeOptions = {
          host,
          port,
          secure,
          requireTLS,
          pool: Boolean(emailConfig.pool),
          maxConnections: emailConfig.maxConnections,
          maxMessages: emailConfig.maxMessages,
          rateDelta: emailConfig.rateDelta,
          rateLimit: emailConfig.rateLimit,
          connectionTimeout: emailConfig.connectionTimeout,
          greetingTimeout: emailConfig.greetingTimeout,
          socketTimeout: emailConfig.socketTimeout,
          tls: {
            minVersion: emailConfig.tlsMinVersion || "TLSv1.2",
            rejectUnauthorized: emailConfig.rejectUnauthorized !== false,
          },
          messageIdDomain: emailConfig.messageIdDomain,
          defaultFrom, // Added for clarity
        };
        console.info("[SMTP] Transporter configured:", safeOptions);
      } catch (_) {}
    }
  }
  // Update branding context on subsequent calls as well (singleton transporter)
  if (branding && Object.keys(branding).length > 0) {
    setCustomBranding(branding as Record<string, any>);
  } else {
    clearCustomBranding();
  }
  return transporter;
};

/**
 * Optionally verify the transporter connectivity and configuration.
 * Useful for health checks and readiness probes.
 */
export async function verifyTransporter(): Promise<void> {
  const t = createTransporter();
  await t.verify();
}


