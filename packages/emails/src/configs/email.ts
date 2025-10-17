import path from "path";
import fs from "fs";
import {
  requireEnvStr,
  requireEnvNum,
  optionalEnvStr,
  optionalEnvNum,
  requireEnvBool,
} from "@repo/utils";
import {
  defaultTheme,
  getLegacyCSSVariables,
  darkTheme,
} from "@repo/design-system";
import { type senderConfig, type createTransporter } from "../schemas/email";

export function getEmailConfig() {
  /* ---------------- Template Configuration ---------------- */
  const pkgRoot = path.resolve(__dirname, "..");
  const distTemplates = path.join(pkgRoot, "templates");
  const srcTemplates = path.join(pkgRoot, "src", "templates");

  // Allow overriding the template directory via env (absolute or relative to package root)
  const envTemplateDir = optionalEnvStr("EMAIL_TEMPLATE_DIR");
  const resolvedTemplates = envTemplateDir
    ? path.isAbsolute(envTemplateDir)
      ? envTemplateDir
      : path.join(pkgRoot, envTemplateDir)
    : fs.existsSync(distTemplates)
      ? distTemplates
      : srcTemplates;

  /* ---------------- CSS Variables Configuration ---------------- */
  // Generate CSS variables from design system theme
  const designSystemCssVariables = getLegacyCSSVariables(defaultTheme);

  /* ---------------- SMTP Configuration ---------------- */
  const smtpHost = requireEnvStr("SMTP_HOST");
  const smtpPort = requireEnvNum("SMTP_PORT", 465);
  const smtpUser = requireEnvStr("SMTP_USER");
  const smtpPassword = requireEnvStr("SMTP_PASSWORD");

  /* ---------------- Email Configuration ---------------- */
  const MAX_TOTAL_ATTACHMENTS_BYTES = requireEnvNum(
    "EMAIL_MAX_TOTAL_ATTACHMENTS_BYTES",
    20 * 1024 * 1024,
  ); // 20 MB
  const MAX_TOTAL_RECIPIENTS = requireEnvNum("EMAIL_MAX_TOTAL_RECIPIENTS", 100); // cap across to + cc + bcc
  const MAX_TEMPLATE_SIZE = requireEnvNum(
    "EMAIL_MAX_TEMPLATE_SIZE",
    1024 * 1024,
  ); // 1 MB
  const EMAIL_TEMPLATE_CACHE_MAX_SIZE = requireEnvNum(
    "EMAIL_TEMPLATE_CACHE_MAX_SIZE",
    100,
  );
  const EMAIL_TEMPLATE_CACHE_TTL = requireEnvNum(
    "EMAIL_TEMPLATE_CACHE_TTL",
    8 * 60 * 60 * 1000,
  ); // 8 hours

  /* ---------------- Email Transporter Configuration ---------------- */
  const EMAIL_SECURE = requireEnvBool("EMAIL_SECURE", true);
  const EMAIL_REQUIRE_TLS = requireEnvBool("EMAIL_REQUIRE_TLS", true);
  const EMAIL_REJECT_UNAUTHORIZED = requireEnvBool(
    "EMAIL_REJECT_UNAUTHORIZED",
    true,
  );
  const EMAIL_MESSAGE_ID_DOMAIN = optionalEnvStr("EMAIL_MESSAGE_ID_DOMAIN");
  const EMAIL_DEBUG = requireEnvBool("EMAIL_DEBUG", false);
  const HTML_TO_TEXT_WORDWRAP = optionalEnvNum("HTML_TO_TEXT_WORDWRAP");

  /* ---------------- Email Sender Configuration ---------------- */
  const EMAIL_FROM = optionalEnvStr("EMAIL_FROM");
  const EMAIL_ALIAS = optionalEnvStr("EMAIL_ALIAS");

  return {
    // Template Configuration
    templateFolderPath: resolvedTemplates,
    // CSS Variables Configuration
    cssVariables: {
      ...designSystemCssVariables,
    },
    // SMTP Configuration
    smtpHost,
    smtpPort,
    smtpUser,
    smtpPassword,
    // Email Configuration
    MAX_TOTAL_ATTACHMENTS_BYTES,
    MAX_TOTAL_RECIPIENTS,
    MAX_TEMPLATE_SIZE,
    EMAIL_TEMPLATE_CACHE_MAX_SIZE,
    EMAIL_TEMPLATE_CACHE_TTL,
    // Email Sender Configuration
    senderDetails: {
      from: EMAIL_FROM,
      alias: EMAIL_ALIAS,
    } as Partial<senderConfig>,
    // Email Transporter Configuration
    transporterOptions: {
      secure: EMAIL_SECURE,
      requireTLS: EMAIL_REQUIRE_TLS,
      rejectUnauthorized: EMAIL_REJECT_UNAUTHORIZED,
      messageIdDomain: EMAIL_MESSAGE_ID_DOMAIN,
      debug: EMAIL_DEBUG,
      htmlToTextOptions: HTML_TO_TEXT_WORDWRAP
        ? { wordwrap: HTML_TO_TEXT_WORDWRAP }
        : undefined,
    } as Partial<createTransporter>,
  };
}

/**
 * Get CSS variables for a specific theme
 * @param themeName - The theme to use ('default' or 'dark')
 * @returns CSS variables object
 */
export function getThemeCssVariables(
  themeName: "default" | "dark" = "default",
): Record<string, string> {
  const { darkTheme } = require("@repo/design-system");
  const theme = themeName === "dark" ? darkTheme : defaultTheme;
  return getLegacyCSSVariables(theme);
}
