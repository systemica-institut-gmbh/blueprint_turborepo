import nodemailer from "nodemailer";
import { htmlToText } from "html-to-text";
import SMTPTransport from "nodemailer/lib/smtp-transport";
import type { brandingData } from "../interfaces";
import { getConfig, setCustomBranding, clearCustomBranding } from "../configs";

let transporter: nodemailer.Transporter | null = null;

export function resetTransporter(): void {
  transporter = null;
}

export const createTransport = (branding?: brandingData | null): nodemailer.Transporter => {
  if (process.env.NODE_ENV === "test") {
    transporter = null;
  }

  if (!transporter) {
    const config = getConfig();
    
    // Apply branding overrides if provided
    if (branding && Object.keys(branding).length > 0) {
      setCustomBranding(branding);
    } else {
      clearCustomBranding();
    }

    const { emailHost: host, emailPort, emailUser: user, emailPassword: pass, emailFrom } = config;
    const port = Number(emailPort);

    if (!host || !port || !user || !pass) {
      throw new Error("Email configuration is not properly set.");
    }

    if (!emailFrom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailFrom.replace(/.*</, "").replace(/>.*$/, ""))) {
      throw new Error("Invalid from email address in configuration.");
    }

    const secure = config.secure ?? port === 465;
    const requireTLS = config.requireTLS;
    const enableDebug = process.env.SMTP_DEBUG?.toLowerCase() === "true";

    // Create base transport options that match the test expectations
    const tlsOptions: SMTPTransport.Options['tls'] = {};
    
    // Only add tls options if they are defined
    if (config.tlsMinVersion) {
      tlsOptions.minVersion = config.tlsMinVersion as any; // Type assertion needed for tls version
    }
    if (config.rejectUnauthorized !== undefined) {
      tlsOptions.rejectUnauthorized = config.rejectUnauthorized;
    }

    // Create base transport options with required properties
    const transportOptions: SMTPTransport.Options = {
      host,
      port,
      secure,
      auth: {
        user,
        pass,
      },
      // Add connection-specific options
      ...(config.pool !== undefined ? { pool: config.pool } : {}),
      ...(config.maxConnections !== undefined ? { maxConnections: config.maxConnections } : {}),
      ...(config.maxMessages !== undefined ? { maxMessages: config.maxMessages } : {}),
      ...(config.rateDelta !== undefined ? { rateDelta: config.rateDelta } : {}),
      ...(config.rateLimit !== undefined ? { rateLimit: config.rateLimit } : {}),
      ...(config.connectionTimeout !== undefined ? { connectionTimeout: config.connectionTimeout } : {}),
      ...(config.greetingTimeout !== undefined ? { greetingTimeout: config.greetingTimeout } : {}),
      ...(config.socketTimeout !== undefined ? { socketTimeout: config.socketTimeout } : {}),
      ...(config.keepAlive !== undefined ? { keepAlive: config.keepAlive as any } : {}),
      ...(Object.keys(tlsOptions).length > 0 ? { tls: tlsOptions } : {}),
      debug: enableDebug,
      // Use a simple boolean logger for now to avoid type issues
      // The Logger interface from nodemailer expects a more complex type
      logger: enableDebug,
      disableFileAccess: true,
      disableUrlAccess: true,
      ...(config.servername ? { name: config.servername } : {}),
      ...(config.requireTLS !== undefined ? { requireTLS: config.requireTLS } : {}),
      dnsTimeout: 10000, // 10 seconds default
    };

    transporter = nodemailer.createTransport(transportOptions, { from: emailFrom });

    transporter.use("compile", (mail, callback) => {
      try {
        const data = mail.data as { html?: string; text?: string };
        if (data?.html && !data.text) {
          const config = getConfig();
          data.text = htmlToText(data.html,  { wordwrap: 120 });
        }
      } catch (error) {
        console.error("Error compiling email:", error);
      } finally {
        callback();
      }
    });

    if (enableDebug) {
      const config = getConfig();
      console.info("[SMTP] Transporter configured:", {
        ...transportOptions,
        auth: { user },
        emailFrom,
        config: {
          ...config,
          emailPassword: '***', // Hide password in logs
          auth: undefined, // Remove auth from config
        },
      });
    }
  }

  // Set custom branding if provided
  if (branding) {
    setCustomBranding(branding);
  } else {
    clearCustomBranding();
  }
  
  return transporter;
};

export interface TransporterVerification {
  success: boolean;
  message: string;
  status?: number;
}

export async function verifyTransporter(): Promise<TransporterVerification> {
  try {
    const t = createTransport();
    await t.verify();
    return { success: true, status: 200, message: 'SMTP connection verified successfully' };
  } catch (error) {
    return { 
      success: false,
      status: 500,
      message: error instanceof Error ? error.message : 'Failed to verify SMTP connection' 
    };
  }
}
