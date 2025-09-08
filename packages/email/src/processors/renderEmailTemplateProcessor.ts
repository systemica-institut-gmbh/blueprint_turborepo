import fs from "fs/promises";
import path from "path";
import { getConfig } from "../configs";
import { htmlToText } from "html-to-text";
import { type SmtpTemplate } from "../interfaces/smtpInterface";
import type { BrandingData } from "../interfaces";

const staticEmailCache: Map<string, string> = new Map();

/**
 * Safely replaces placeholders in a string with escaped values from a data object.
 * Normalizes values to strings and escapes to prevent injection.
 * @param content - The content string with placeholders (e.g., {{key}}).
 * @param data - The data object with values to replace placeholders.
 * @returns The content with placeholders safely replaced.
 */
const replacePlaceholders = (content: string, data: Record<string, any>): string => {
  let result = content;
  for (const [key, value] of Object.entries(data)) {
    // Normalize to string and escape special characters
    const safeValue = String(value ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[m] ?? m));
    result = result.replace(new RegExp(`{{${key}}}`, "g"), safeValue);
  }
  return result;
};

/**
 * Retrieves a static email template file from cache or disk.
 */
async function getStaticEmailFile(filePath: string): Promise<string> {
  if (staticEmailCache.has(filePath)) {
    return staticEmailCache.get(filePath)!;
  }
  try {
    const content = await fs.readFile(filePath, "utf8");
    staticEmailCache.set(filePath, content);
    return content;
  } catch (error) {
    console.error(`Error reading email template file ${filePath}:`, error);
    throw error;
  }
}

/**
 * Clears the static email template cache.
 */
export function clearEmailCache(): void {
  staticEmailCache.clear();
}

/**
 * Renders an email template with placeholders and inline assets.
 * Base templates expect: {{content}}, {{greeting}}, {{closing}}, {{> logo}}, {{> footer}}.
 * Components expect: header={{logoSrc}}, greeting={{greetingText}}, closing={{senderClosingName}}, footer={{senderFooterName, ...}}.
 * @param template - The template parameters (contentFileName, baseData, contentData, etc.).
 * @param options - Options like disableTemplateCache and messageIdSeed for CIDs.
 * @returns Promise<{ html: string, text: string, inline: Array<{ cid: string, filename: string, content: string | Buffer, contentType: string }> }>
 */
export const renderEmailTemplate = async (
  template: SmtpTemplate,
  options: { disableTemplateCache?: boolean; messageIdSeed?: string; brandingOverrides?: BrandingData } = {}
): Promise<{ html: string; text: string; inline: Array<{ cid: string; filename: string; content: string | Buffer; contentType: string }> }> => {
  const { disableTemplateCache = false, messageIdSeed = "default-seed" } = options;
  const emailConfig = getConfig();
  const templateFolder = emailConfig.templateFolderPath || path.resolve(__dirname, "..", "templates");
  const fallbackTemplateFolder = path.resolve(__dirname, "..", "templates");

  // Clear cache if disabled
  if (disableTemplateCache) clearEmailCache();

  // Check template existence
  const templateChecks = await Promise.all([
    fs.access(path.join(templateFolder, "base.html")).then(() => true).catch(() => false),
    fs.access(path.join(templateFolder, "components", "header.html")).then(() => true).catch(() => false),
    fs.access(path.join(templateFolder, "components", "footer.html")).then(() => true).catch(() => false),
    fs.access(path.join(templateFolder, "components", "greeting.html")).then(() => true).catch(() => false),
    fs.access(path.join(templateFolder, "components", "closing.html")).then(() => true).catch(() => false),
    fs.access(path.join(templateFolder, "contents", `${template.contentFileName}.html`)).then(() => true).catch(() => false),
  ]);

  const [isBaseTemplateExists, isHeaderTemplateExists, isFooterTemplateExists, isGreetingTemplateExists, isClosingTemplateExists, isContentTemplateExists] = templateChecks;

  // Load templates
  const templates = await Promise.all([
    getStaticEmailFile(path.join(isBaseTemplateExists ? templateFolder : fallbackTemplateFolder, "base.html")),
    getStaticEmailFile(path.join(isHeaderTemplateExists ? templateFolder : fallbackTemplateFolder, "components", "header.html")),
    getStaticEmailFile(path.join(isGreetingTemplateExists ? templateFolder : fallbackTemplateFolder, "components", "greeting.html")),
    getStaticEmailFile(path.join(isClosingTemplateExists ? templateFolder : fallbackTemplateFolder, "components", "closing.html")),
    getStaticEmailFile(path.join(isFooterTemplateExists ? templateFolder : fallbackTemplateFolder, "components", "footer.html")),
    getStaticEmailFile(path.join(isContentTemplateExists ? templateFolder : fallbackTemplateFolder, "contents", `${template.contentFileName}.html`)),
  ]);

  const [baseTemplate, headerTemplate, greetingTemplate, closingTemplate, footerTemplate, contentTemplate] = templates;

  // Merge branding overrides from options, if provided
  const branding = options.brandingOverrides || {};
  // BrandingData is flat; map relevant keys into section-specific data
  const headerData = {
    ...(emailConfig.headerData || {}),
    ...(branding.logoSrc !== undefined ? { logoSrc: branding.logoSrc } : {}),
    ...(branding.logoHref !== undefined ? { logoHref: branding.logoHref } : {}),
    ...(branding.logoAlt !== undefined ? { logoAlt: branding.logoAlt } : {})
  };
  const footerData = {
    ...(emailConfig.footerData || {}),
    ...(branding.senderFooterName !== undefined ? { senderFooterName: branding.senderFooterName } : {}),
    ...(branding.senderStreetAddress !== undefined ? { senderStreetAddress: branding.senderStreetAddress } : {}),
    ...(branding.senderPlace !== undefined ? { senderPlace: branding.senderPlace } : {}),
    ...(branding.senderPostCode !== undefined ? { senderPostCode: branding.senderPostCode } : {}),
    ...(branding.senderVATorTaxID !== undefined ? { senderVATorTaxID: branding.senderVATorTaxID } : {}),
    ...(branding.senderTelephone !== undefined ? { senderTelephone: branding.senderTelephone } : {}),
    ...(branding.senderEmailAddress !== undefined ? { senderEmailAddress: branding.senderEmailAddress } : {}),
    ...(branding.senderWebAddress !== undefined ? { senderWebAddress: branding.senderWebAddress } : {})
  };
  const closingData = {
    ...(emailConfig.closingData || {}),
    ...(branding.senderClosingName !== undefined ? { senderClosingName: branding.senderClosingName } : {})
  };

  // Replace placeholders
  const headerContent = replacePlaceholders(headerTemplate, headerData);
  const baseContent = replacePlaceholders(baseTemplate, template.baseData || {});
  const greetingContent = replacePlaceholders(greetingTemplate, template.greetingsData || {});
  const mainContent = replacePlaceholders(contentTemplate, template.contentData || {});
  const closingContent = replacePlaceholders(closingTemplate, closingData);
  const footerContent = replacePlaceholders(footerTemplate, footerData);

  // Assemble final HTML
  let html = baseContent
    .replace("{{> logo}}", headerContent)
    .replace("{{{greeting}}}", greetingContent)
    .replace("{{{content}}}", mainContent)
    .replace("{{{closing}}}", closingContent)
    .replace("{{> footer}}", footerContent);

  // Replace CSS variables
  const cssVariables = emailConfig.cssVariables || {};
  Object.entries(cssVariables).forEach(([key, value]) => {
    if (key.startsWith("--")) {
      const variableRegex = new RegExp(`var\\(${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`, "g");
      html = html.replace(variableRegex, value as string);
    }
  });

  // Generate deterministic CIDs for inline assets
  
  
  // Convert HTML to text
  const text = htmlToText(html, emailConfig.htmlToTextOptions || { wordwrap: 120 });

  // Placeholder for inline assets; populate when processing images or other inline resources
  const inline: Array<{ cid: string; filename: string; content: string | Buffer; contentType: string }> = [];

  return { html, text, inline };
};

// Backward-compatible alias: previous API returned only the HTML string.
// Keep the old name to avoid breaking imports in other packages/tests.
export const renderEmailTemplateProcessor = async (
  template: SmtpTemplate,
  options: { disableTemplateCache?: boolean; messageIdSeed?: string; brandingOverrides?: BrandingData } = {}
): Promise<{ html: string; text: string; inline: Array<{ cid: string; filename: string; content: string | Buffer; contentType: string }> }> => {
  const { html, text, inline } = await renderEmailTemplate(template, options);
  return { html, text, inline };
};


