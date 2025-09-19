import fs from "fs/promises";
import path from "path";
import { htmlToText } from "html-to-text";
import { type SmtpTemplate } from "../interfaces/smtpInterface";
import type { BrandingData } from "../interfaces";
import { getConfig } from "../configs";

const staticEmailCache: Map<string, string> = new Map();

const CACHE_DEBUG = String(process.env.EMAIL_TEMPLATE_CACHE_DEBUG || "").toLowerCase() === "true";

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
 * Retrieves a static email template file from application memory cache or disk.
 * Caches the RAW file contents (no rendering substitutions) to in-memory cache only.
 */
async function getStaticEmailFile(filePath: string, useCache: boolean = true): Promise<string> {
  if (!useCache) {
    // Bypass memory cache, do not populate cache either
    try {
      if (CACHE_DEBUG) console.info(`[TplCache] BYPASS read: ${filePath}`);
      return await fs.readFile(filePath, "utf8");
    } catch (error) {
      if (CACHE_DEBUG) console.info(`[TplCache] File not found, returning empty string: ${filePath}`);
      return '';
    }
  }
  // 1) In-memory cache
  if (staticEmailCache.has(filePath)) {
    if (CACHE_DEBUG) console.info(`[TplCache] HIT memory: ${filePath}`);
    return staticEmailCache.get(filePath)!;
  }

  // 2) Disk read and populate memory cache
  try {
    const content = await fs.readFile(filePath, "utf8");
    if (CACHE_DEBUG) console.info(`[TplCache] MISS -> disk: ${filePath}`);
    staticEmailCache.set(filePath, content);
    return content;
  } catch (error) {
    if (CACHE_DEBUG) console.info(`[TplCache] File not found, returning empty string: ${filePath}`);
    return '';
  }
}

/**
 * Clears the static email template cache.
 * @param forceClear - If true, forces clearing the cache even if in production (default: false)
 */
export function clearEmailCache(forceClear: boolean = false): void {
  if (process.env.NODE_ENV !== 'production' || forceClear) {
    staticEmailCache.clear();
  }
}

/**
 * Snapshot current cache state for diagnostics.
 * Returns memory cache keys.
 */
export async function getEmailTemplateCacheSnapshot(): Promise<{
  memoryKeys: string[];
}> {
  const memoryKeys = Array.from(staticEmailCache.keys());
  return { memoryKeys };
}

/**
 * Generates a deterministic Content-ID token for an inline asset.
 * Do NOT include the "cid:" URI scheme in the return value; the HTML should reference it as src="cid:<contentId>".
 */
function generateContentId(seed: string, filename: string, domain: string, index: number = 0): string {
  // Create a simple hash of seed + filename + index
  let hash = 0;
  const str = `${seed}|${filename}|${index}`;

  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }

  // Use first 8 chars of hex representation for brevity
  const hex = Math.abs(hash).toString(16).padStart(8, '0').slice(0, 8);
  // Return only the token, Nodemailer will set this as the Content-ID header value
  return `${filename}-${hex}@${domain}`;
}

/**
 * Renders an email template with placeholders and handles inline asset CIDs
 * Base templates expect: {{content}}, {{greeting}}, {{closing}}, {{> logo}}, {{> footer}}.
 * Components expect: header={{logoSrc}}, greeting={{greetingText}}, etc.
 */
export const renderEmailTemplate = async (
  template: SmtpTemplate,
  options: { 
    disableTemplateCache?: boolean; 
    messageIdSeed?: string;
    messageIdDomain?: string;
    brandingOverrides?: BrandingData;
  } = {}
): Promise<{ 
  html: string; 
  text: string; 
  inline: Array<{ contentId: string; filename: string; content?: string | Buffer; contentType?: string }>
}> => {
  const { disableTemplateCache = false, messageIdSeed = "default-seed" } = options;
  const config = getConfig();
  
  // Clear cache if disabled
  if (disableTemplateCache) clearEmailCache(true);

  // Check template existence
  const templateFolder = config.templateFolderPath || path.resolve(__dirname, "..", "templates");
  const fallbackTemplateFolder = path.resolve(__dirname, "..", "templates");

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
  const useCache = !disableTemplateCache; // when disabled, bypass caches entirely for this call
  const templates = await Promise.all([
    getStaticEmailFile(path.join(isBaseTemplateExists ? templateFolder : fallbackTemplateFolder, "base.html"), useCache),
    getStaticEmailFile(path.join(isHeaderTemplateExists ? templateFolder : fallbackTemplateFolder, "components", "header.html"), useCache),
    getStaticEmailFile(path.join(isGreetingTemplateExists ? templateFolder : fallbackTemplateFolder, "components", "greeting.html"), useCache),
    getStaticEmailFile(path.join(isClosingTemplateExists ? templateFolder : fallbackTemplateFolder, "components", "closing.html"), useCache),
    getStaticEmailFile(path.join(isFooterTemplateExists ? templateFolder : fallbackTemplateFolder, "components", "footer.html"), useCache),
    getStaticEmailFile(path.join(isContentTemplateExists ? templateFolder : fallbackTemplateFolder, "contents", `${template.contentFileName}.html`), useCache),
  ]);

  const [baseTemplate, headerTemplate, greetingTemplate, closingTemplate, footerTemplate, contentTemplate] = templates;

  // Merge branding overrides if provided
  const branding = {
    ...config.headerData,
    ...config.footerData,
    ...config.closingData,
    ...(options.brandingOverrides || {})
  };

  // BrandingData is flat; map relevant keys into section-specific data
  const headerData = {
    ...(config.headerData || {}),
    ...(branding.logoSrc !== undefined ? { logoSrc: branding.logoSrc } : {}),
    ...(branding.logoHref !== undefined ? { logoHref: branding.logoHref } : {}),
    ...(branding.logoAlt !== undefined ? { logoAlt: branding.logoAlt } : {})
  };
  const footerData = {
    ...(config.footerData || {}),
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
    ...(config.closingData || {}),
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
  const cssVars = config.cssVariables || {};
  Object.entries(cssVars).forEach(([key, value]) => {
    if (typeof value === 'string') {
      // Replace occurrences of var(--key) with the provided value
      // Escape special regex chars in the key
      const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(`var\\(${escapedKey}\\)`, 'g');
      html = html.replace(pattern, value);
    }
  });

  // Remove any unresolved optional placeholders so they don't appear in the final email
  // This hides tokens like {{additionalNote}} or {{{optionalField}}} when not provided in data
  html = html.replace(/{{\s*[A-Za-z0-9_]+\s*}}/g, "");
  html = html.replace(/{{{\s*[A-Za-z0-9_]+\s*}}}/g, "");

  // After HTML is rendered, find all cid: references and generate deterministic Content-IDs
  const cidMap = new Map<string, string>();
  const seed = String(options.messageIdSeed || "default-seed");
  // Prefer explicit messageIdDomain from options, then configured domain, then last-resort localhost
  const domain = String(options.messageIdDomain || config.messageIdDomain || "localhost");
  
  // Find all cid: references in the HTML
  const cidPattern = /(src=["'])cid:([^"']+)(["'])/gi;
  let match;
  let index = 0;
  
  // First pass: collect all unique cid references
  while ((match = cidPattern.exec(html)) !== null) {
    const [fullMatch, prefix, filename, suffix] = match;
    if (filename && !cidMap.has(filename)) {
      cidMap.set(filename, generateContentId(seed, filename, domain, index++));
    }
  }
  
  // Second pass: replace cid: references with deterministic Content-IDs (keeping the cid: scheme in HTML)
  let processedHtml = html;
  for (const [filename, cid] of cidMap.entries()) {
    const escaped = filename.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    const re = new RegExp(`(src=["'])cid:${escaped}(["'])`, 'gi');
    processedHtml = processedHtml.replace(re, `$1cid:${cid}$2`);
  }

  // Convert HTML to plain text
  const text = htmlToText(processedHtml, {
    ...(config.htmlToTextOptions || {}),
    wordwrap: 130
  });

  // Build inline candidates list from discovered references
  const inline = Array.from(cidMap.entries()).map(([filename, contentId]) => ({ filename, contentId }));

  return { 
    html: processedHtml, 
    text, 
    inline 
  };
};

// Export the renderEmailTemplate function as the default export
export default renderEmailTemplate;

// Backward-compatible alias
export const renderEmailTemplateProcessor = renderEmailTemplate;
