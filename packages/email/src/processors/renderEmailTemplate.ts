import fs from "fs/promises";
import path from "path";
import { getConfig } from "../configs";
import { htmlToText } from "html-to-text";
import { type SmtpTemplate } from "../interfaces/smtpInterface";
import type { BrandingData } from "../interfaces";
import { initRedisClient } from "@repo/shared/configs/redis";

const staticEmailCache: Map<string, string> = new Map();

// Optional Redis cache (lazy init). We cache RAW template files only (no data bindings).
let redisReady = false;
let redisClient: ReturnType<typeof initRedisClient> | null = null;

function getRedisSafely() {
  if (redisReady) return redisClient;
  try {
    redisClient = initRedisClient();
  } catch (e) {
    redisClient = null;
  } finally {
    redisReady = true;
  }
  return redisClient;
}

const REDIS_KEY_PREFIX = "email:tpl:"; // + absolute file path
const TEMPLATE_TTL_SEC = (() => {
  const v = Number(process.env.EMAIL_TEMPLATE_CACHE_TTL || "0");
  return Number.isFinite(v) && v > 0 ? v : 0;
})();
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
 * Retrieves a static email template file from Redis cache (if available) or in-memory, otherwise disk.
 * Caches the RAW file contents (no rendering substitutions) to both Redis and memory.
 */
async function getStaticEmailFile(filePath: string, useCache: boolean = true): Promise<string> {
  if (!useCache) {
    // Bypass both memory and Redis caches, do not populate caches either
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

  // 2) Redis cache
  const redis = getRedisSafely();
  const redisKey = `${REDIS_KEY_PREFIX}${filePath}`;
  if (redis) {
    try {
      const cached = await redis.get(redisKey);
      if (cached != null) {
        if (CACHE_DEBUG) console.info(`[TplCache] HIT redis: ${redisKey}`);
        staticEmailCache.set(filePath, cached);
        return cached;
      }
    } catch (_) {
      // ignore redis failures
    }
  }

  // 3) Disk read and populate caches
  try {
    const content = await fs.readFile(filePath, "utf8");
    if (CACHE_DEBUG) console.info(`[TplCache] MISS -> disk: ${filePath}`);
    staticEmailCache.set(filePath, content);
    if (redis) {
      try {
        if (TEMPLATE_TTL_SEC > 0) {
          if (CACHE_DEBUG) console.info(`[TplCache] SET redis (EX=${TEMPLATE_TTL_SEC}): ${redisKey}`);
          await redis.set(redisKey, content, "EX", TEMPLATE_TTL_SEC);
        } else {
          if (CACHE_DEBUG) console.info(`[TplCache] SET redis (no TTL): ${redisKey}`);
          await redis.set(redisKey, content);
        }
      } catch (_) {
        // ignore redis set failures
      }
    }
    return content;
  } catch (error) {
    if (CACHE_DEBUG) console.info(`[TplCache] File not found, returning empty string: ${filePath}`);
    return '';
  }
}

/**
 * Clears the static email template cache.
 */
export function clearEmailCache(): void {
  staticEmailCache.clear();
}

/**
 * Snapshot current cache state for diagnostics.
 * Returns memory cache keys and Redis keys (by prefix) if Redis is available.
 */
export async function getEmailTemplateCacheSnapshot(): Promise<{
  memoryKeys: string[];
  redisKeys?: string[];
}> {
  const memoryKeys = Array.from(staticEmailCache.keys());
  const redis = getRedisSafely();
  if (!redis) return { memoryKeys };
  try {
    const keys: string[] = await new Promise((resolve, reject) => {
      const out: string[] = [];
      const stream = redis.scanStream({ match: `${REDIS_KEY_PREFIX}*`, count: 200 });
      stream.on("data", (chunk: string[]) => out.push(...chunk));
      stream.on("end", () => resolve(out));
      stream.on("error", reject);
    });
    return { memoryKeys, redisKeys: keys };
  } catch {
    return { memoryKeys };
  }
}

/**
 * Clears RAW template cache entries from Redis by prefix (all templates), or specific paths.
 */
export async function clearEmailRedisCache(paths?: string[]): Promise<void> {
  const redis = getRedisSafely();
  if (!redis) return; // nothing to do

  try {
    if (paths && paths.length > 0) {
      const keys = paths.map((p) => `${REDIS_KEY_PREFIX}${p}`);
      if (keys.length > 0) await redis.del(...keys);
      return;
    }
    // Clear all template keys by scanning prefix
    const stream = redis.scanStream({ match: `${REDIS_KEY_PREFIX}*`, count: 100 });
    const batch: string[] = [];
    await new Promise<void>((resolve, reject) => {
      stream.on("data", async (keys: string[]) => {
        if (keys.length) {
          batch.push(...keys);
          if (batch.length >= 100) {
            await redis.del(...batch.splice(0, batch.length));
          }
        }
      });
      stream.on("end", async () => {
        if (batch.length) await redis.del(...batch);
        resolve();
      });
      stream.on("error", reject);
    });
  } catch (_) {
    // ignore redis errors
  }
}

/**
 * Renders an email template with placeholders and inline assets.
 * Base templates expect: {{content}}, {{greeting}}, {{closing}}, {{> logo}}, {{> footer}}.
 * Components expect: header={{logoSrc}}, greeting={{greetingText}}, closing={{senderClosingName}}, footer={{senderFooterName, ...}}.
 * @param template - The template parameters (contentFileName, baseData, contentData, etc.).
 * @param options - Options like disableTemplateCache and messageIdSeed for CIDs.
 * @returns Promise<{ html: string, text: string, inline: Array<{ cid: string, filename: string, content: string | Buffer, contentType: string }> }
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
  
  
  // Remove any unresolved optional placeholders so they don't appear in the final email
  // This hides tokens like {{additionalNote}} or {{{optionalField}}} when not provided in data
  html = html.replace(/{{\s*[A-Za-z0-9_]+\s*}}/g, "");
  html = html.replace(/{{{\s*[A-Za-z0-9_]+\s*}}}/g, "");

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
