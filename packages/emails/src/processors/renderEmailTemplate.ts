import fs from "fs/promises";
import path from "path";
import Handlebars from "handlebars";
import { htmlToText } from "html-to-text";
import { type smtpTemplate } from "../interfaces/email";
import type { brandingData } from "../interfaces";
import { getConfig } from "../configs";

const MAX_CACHE_SIZE = 100;
const staticEmailCache: Map<string, string> = new Map();
const compiledTemplateCache: Map<string, Handlebars.TemplateDelegate> = new Map();

const CACHE_DEBUG = String(process.env.EMAIL_TEMPLATE_CACHE_DEBUG || "").toLowerCase() === "true";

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
      if (CACHE_DEBUG) console.error(`[TplCache] File not found: ${filePath}`, error);
      throw new Error(`Email template file not found: ${filePath}`);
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
    
    // Cache eviction: Remove oldest entry if cache is full
    if (staticEmailCache.size >= MAX_CACHE_SIZE) {
      const firstKey = staticEmailCache.keys().next().value;
      if (firstKey) {
        staticEmailCache.delete(firstKey);
      }
    }
    
    staticEmailCache.set(filePath, content);
    return content;
  } catch (error) {
    if (CACHE_DEBUG) console.error(`[TplCache] File not found: ${filePath}`, error);
    throw new Error(`Email template file not found: ${filePath}`);
  }
}

/**
 * Clears the static email template cache.
 * @param forceClear - If true, forces clearing the cache even if in production (default: false)
 */
export function clearEmailCache(forceClear: boolean = false): void {
  if (process.env.NODE_ENV !== 'production' || forceClear) {
    staticEmailCache.clear();
    compiledTemplateCache.clear();
  }
}

/**
 * Snapshot current cache state for diagnostics.
 * Returns memory cache keys.
 */
export async function getEmailTemplateCacheSnapshot(): Promise<{
  memoryKeys: string[];
  compiledTemplateCount: number;
}> {
  const memoryKeys = Array.from(staticEmailCache.keys());
  const compiledTemplateCount = compiledTemplateCache.size;
  return { memoryKeys, compiledTemplateCount };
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
 * @private
 * Loads all required email templates (base, components, content) with fallback logic.
 */
async function loadAllTemplates(
  templateFolder: string,
  fallbackTemplateFolder: string,
  contentFileName: string,
  useCache: boolean
): Promise<{
  baseTemplate: string;
  headerTemplate: string;
  greetingTemplate: string;
  closingTemplate: string;
  footerTemplate: string;
  contentTemplate: string;
}> {
  // Security: Sanitize contentFileName to prevent path traversal attacks.
  // It should be a simple name, not a path.
  const sanitized = path.basename(contentFileName);
  if (sanitized !== contentFileName || sanitized.includes('.') || sanitized.includes('%')) {
    throw new Error(`Invalid contentFileName: ${contentFileName}. Only simple filenames allowed.`);
  }

  const loadTemplateWithFallback = async (primaryPath: string, fallbackPath: string): Promise<string> => {
    try {
      return await getStaticEmailFile(primaryPath, useCache);
    } catch (primaryError) {
      try {
        return await getStaticEmailFile(fallbackPath, useCache);
      } catch (fallbackError) {
        throw primaryError;
      }
    }
  };

  const [baseTemplate, headerTemplate, greetingTemplate, closingTemplate, footerTemplate, contentTemplate] = await Promise.all([
    loadTemplateWithFallback(path.join(templateFolder, "base.html"), path.join(fallbackTemplateFolder, "base.html")),
    loadTemplateWithFallback(path.join(templateFolder, "components", "header.html"), path.join(fallbackTemplateFolder, "components", "header.html")),
    loadTemplateWithFallback(path.join(templateFolder, "components", "greeting.html"), path.join(fallbackTemplateFolder, "components", "greeting.html")),
    loadTemplateWithFallback(path.join(templateFolder, "components", "closing.html"), path.join(fallbackTemplateFolder, "components", "closing.html")),
    loadTemplateWithFallback(path.join(templateFolder, "components", "footer.html"), path.join(fallbackTemplateFolder, "components", "footer.html")),
    loadTemplateWithFallback(path.join(templateFolder, "contents", `${contentFileName}.html`), path.join(fallbackTemplateFolder, "contents", `${contentFileName}.html`)),
  ]);

  return { baseTemplate, headerTemplate, greetingTemplate, closingTemplate, footerTemplate, contentTemplate };
}

/**
 * @private
 * Merges configuration, branding overrides, and template data into structured objects for rendering.
 */
function prepareTemplateData(
  config: ReturnType<typeof getConfig>,
  template: smtpTemplate,
  brandingOverrides?: brandingData
): {
  headerData: Record<string, any>;
  footerData: Record<string, any>;
  closingData: Record<string, any>;
  baseData: Record<string, any>;
  greetingsData: Record<string, any>;
  contentData: Record<string, any>;
} {
  const branding = {
    ...config.headerData,
    ...config.footerData,
    ...config.closingData,
    ...(brandingOverrides || {})
  };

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

  return {
    headerData,
    footerData,
    closingData,
    baseData: template.baseData || {},
    greetingsData: template.greetingsData || {},
    contentData: template.contentData || {},
  };
}

/**
 * @private
 * Assembles the final HTML by rendering components, injecting them into the base template,
 * and applying CSS variables and cleaning up placeholders.
 */
function assembleAndRenderHtml(
  templates: Awaited<ReturnType<typeof loadAllTemplates>>,
  data: ReturnType<typeof prepareTemplateData>,
  config: ReturnType<typeof getConfig>
): string {
  // Optimization: Use a sandboxed Handlebars instance and cache compiled templates.
  const handlebars = Handlebars.create();

  // 1. Register components as partials in the sandboxed instance
  handlebars.registerPartial("logo", templates.headerTemplate);
  handlebars.registerPartial("greeting", templates.greetingTemplate);
  handlebars.registerPartial("content", templates.contentTemplate);
  handlebars.registerPartial("closing", templates.closingTemplate);
  handlebars.registerPartial("footer", templates.footerTemplate);

  // 2. Compile the main base template, using a cache to avoid re-compilation
  let compiledBaseTemplate = compiledTemplateCache.get(templates.baseTemplate);
  if (!compiledBaseTemplate) {
    compiledBaseTemplate = handlebars.compile(templates.baseTemplate);
    
    // Cache eviction: Remove oldest entry if cache is full
    if (compiledTemplateCache.size >= MAX_CACHE_SIZE) {
      const firstKey = compiledTemplateCache.keys().next().value;
      if (firstKey) {
        compiledTemplateCache.delete(firstKey);
      }
    }
    
    compiledTemplateCache.set(templates.baseTemplate, compiledBaseTemplate);
  }

  // 3. Merge all data sources into a single context for rendering
  const fullContext = {
    ...data.baseData,
    ...data.headerData,
    ...data.greetingsData,
    ...data.contentData,
    ...data.closingData,
    ...data.footerData,
  };

  // 4. Render the template. The sandboxed Handlebars instance handles all replacements and escaping.
  let html = compiledBaseTemplate(fullContext);

  // The CSS variable replacement can remain as it is a custom feature
  const cssVars = config.cssVariables || {};
  Object.entries(cssVars).forEach(([key, value]) => {
    if (typeof value !== 'string') return;

    // Security: Sanitize CSS values to prevent XSS. This is a basic check.
    // 1. Disallow < and > to prevent HTML tag injection.
    if (/[<>]/.test(value)) {
      console.warn(`[Security] Potentially unsafe HTML characters in CSS value for key "${key}". Skipping replacement.`);
      return;
    }
    // 2. Disallow "javascript:" protocol in url().
    if (/url\s*\(\s*['"]?\s*javascript:/i.test(value)) {
      console.warn(`[Security] Potentially unsafe "javascript:" URL in CSS value for key "${key}". Skipping replacement.`);
      return;
    }

    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`var\\(${escapedKey}\\)`, 'g');
    html = html.replace(pattern, value);
  });

  return html;
}

/**
 * @private
 * Processes an HTML string to find all `cid:` references, generates deterministic Content-IDs,
 * and replaces the references in the HTML.
 */
function processCids(
  html: string,
  messageIdSeed: string,
  messageIdDomain: string
): {
  processedHtml: string;
  inline: Array<{ filename: string; contentId: string }>;
} {
  const cidMap = new Map<string, string>();
  const seed = messageIdSeed;
  const domain = messageIdDomain;
  
  const cidPattern = /(src=["'])cid:([^"']+)(["'])/gi;
  let match;
  let index = 0;
  
  // First pass: collect all unique cid references (filenames)
  while ((match = cidPattern.exec(html)) !== null) {
    const filename = match[2];
    if (filename && !cidMap.has(filename)) {
      cidMap.set(filename, generateContentId(seed, filename, domain, index++));
    }
  }
  
  // Second pass: replace cid: references with the generated deterministic Content-IDs
  let processedHtml = html;
  for (const [filename, cid] of cidMap.entries()) {
    const escaped = filename.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    const re = new RegExp(`(src=["'])cid:${escaped}(["'])`, 'gi');
    processedHtml = processedHtml.replace(re, `$1cid:${cid}$2`);
  }

  const inline = Array.from(cidMap.entries()).map(([filename, contentId]) => ({ filename, contentId }));

  return { processedHtml, inline };
}

/**
 * Renders an email template with placeholders and handles inline asset CIDs
 * Base templates expect: {{content}}, {{greeting}}, {{closing}}, {{> logo}}, {{> footer}}.
 * Components expect: header={{logoSrc}}, greeting={{greetingText}}, etc.
 */
export const renderEmailTemplateProcessor = async (
  template: smtpTemplate,
  options: { 
    disableTemplateCache?: boolean; 
    messageIdSeed?: string;
    messageIdDomain?: string;
    brandingOverrides?: brandingData;
  } = {}
): Promise<{ 
  html: string; 
  text: string; 
  inline: Array<{ contentId: string; filename: string; content?: string | Buffer; contentType?: string }>
}> => {
  const { disableTemplateCache = false, messageIdSeed = "default-seed" } = options;
  const config = getConfig();
  
  if (disableTemplateCache) clearEmailCache(true);

  const templateFolder = config.templateFolderPath || path.resolve(__dirname, "..", "templates");
  const fallbackTemplateFolder = path.resolve(__dirname, "..", "templates");
  const useCache = !disableTemplateCache;

  // 1. Load all templates
  const templates = await loadAllTemplates(templateFolder, fallbackTemplateFolder, template.contentFileName, useCache);

  // 2. Prepare all data for rendering
  const data = prepareTemplateData(config, template, options.brandingOverrides);

  // 3. Assemble the raw HTML
  const rawHtml = assembleAndRenderHtml(templates, data, config);

  // 4. Process CIDs for inline assets
  const domain = String(options.messageIdDomain || config.messageIdDomain || "localhost");
  const { processedHtml, inline } = processCids(rawHtml, messageIdSeed, domain);

  // Helper to guess MIME type from filename extension for inline attachments
  const guessContentType = (filename: string): string | undefined => {
    const ext = path.extname(filename).toLowerCase();
    switch (ext) {
      case '.png': return 'image/png';
      case '.jpg':
      case '.jpeg': return 'image/jpeg';
      case '.gif': return 'image/gif';
      case '.svg': return 'image/svg+xml';
      case '.webp': return 'image/webp';
      case '.bmp': return 'image/bmp';
      case '.ico': return 'image/x-icon';
      default: return undefined;
    }
  };

  // Enrich inline list with best-effort contentType so senders can attach with correct MIME
  const inlineWithTypes = inline.map(({ filename, contentId }) => ({
    filename,
    contentId,
    contentType: guessContentType(filename),
  }));

  // 5. Generate plain text version
  const text = htmlToText(processedHtml, {
    ...(config.htmlToTextOptions || {}),
    wordwrap: config.htmlToTextOptions?.wordwrap === true
      ? 130
      : config.htmlToTextOptions?.wordwrap ?? 130,
  });

  // 6. Return final result
  return { 
    html: processedHtml, 
    text, 
    inline: inlineWithTypes 
  };
};

// Export the renderEmailTemplate function as the default export
export default renderEmailTemplateProcessor;
