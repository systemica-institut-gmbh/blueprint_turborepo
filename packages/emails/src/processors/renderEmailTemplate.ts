import fs from "fs/promises";
import path from "path";
import { htmlToText } from "html-to-text";
import { getEmailConfig } from "../configs/email";
import {
  emailTemplateSchema,
  type emailTemplate,
} from "../schemas/templateParameters";
import {
  replaceCssVariables,
  validateAndResolvePath,
  CacheManager,
  escapeHtml,
} from "@repo/utils";
import { getCSSVariables, type Theme } from "@repo/design-system";

// Global template cache instance using centralized CacheManager
let templateCache: CacheManager<string> | null = null;

/**
 * Get or create the global template cache instance
 */
function getTemplateCache(): CacheManager<string> {
  if (!templateCache) {
    const config = getEmailConfig();
    templateCache = new CacheManager<string>(
      config.EMAIL_TEMPLATE_CACHE_MAX_SIZE,
      config.EMAIL_TEMPLATE_CACHE_TTL,
    );
  }
  return templateCache;
}

/**
 * Simple template engine using native string replacement
 */
class SimpleTemplateEngine {
  /**
   * Enhanced compile that supports conditional rendering with {{#if variable}}...{{else}}...{{/if}}
   * and nested object properties like {{object.property}}
   */
  static compileWithConditionals(
    template: string,
  ): (data: Record<string, unknown>) => string {
    return (data: Record<string, unknown>) => {
      let result = template;

      // Handle {{#if variable}}...{{else if}}...{{else}}...{{/if}} blocks
      result = result.replace(
        /\{\{#if\s+([^}]+)\}\}([\s\S]*?)\{\{\/if\}\}/g,
        (match, condition, content) => {
          const trimmedCondition = condition.trim();

          // Check if there's an {{else if}} or {{else}} block
          const elseIfMatch = content.match(
            /^([\s\S]*?)\{\{else\s+if\s+([^}]+)\}\}([\s\S]*)$/,
          );
          const elseMatch = content.match(/^([\s\S]*?)\{\{else\}\}([\s\S]*)$/);

          const value = this.getNestedValue(data, trimmedCondition);
          const hasValue =
            value !== undefined && value !== null && value !== "";

          if (hasValue) {
            // Process the if block content (before {{else}})
            const ifContent = elseIfMatch
              ? elseIfMatch[1]
              : elseMatch
                ? elseMatch[1]
                : content;
            return this.compileWithConditionals(ifContent)(data);
          } else if (elseIfMatch) {
            // Process the {{else if}} block
            const elseIfCondition = elseIfMatch[2].trim();
            const elseIfValue = this.getNestedValue(data, elseIfCondition);
            const hasElseIfValue =
              elseIfValue !== undefined &&
              elseIfValue !== null &&
              elseIfValue !== "";

            const elseIfContent = elseIfMatch[3];
            // Check if there's another {{else}} after this {{else if}}
            const nestedElseMatch = elseIfContent.match(
              /^([\s\S]*?)\{\{else\}\}([\s\S]*)$/,
            );

            if (hasElseIfValue) {
              const contentToProcess = nestedElseMatch
                ? nestedElseMatch[1]
                : elseIfContent;
              return this.compileWithConditionals(contentToProcess)(data);
            } else if (nestedElseMatch) {
              // Process the final {{else}} block
              return this.compileWithConditionals(nestedElseMatch[2])(data);
            }
            return "";
          } else if (elseMatch) {
            // Process the {{else}} block
            return this.compileWithConditionals(elseMatch[2])(data);
          }

          return "";
        },
      );

      // Handle regular {{variable}} replacements (including nested properties)
      result = result.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
        const trimmedKey = key.trim();
        const value = this.getNestedValue(data, trimmedKey);
        if (value === undefined) return "";
        return escapeHtml(String(value));
      });

      return result;
    };
  }

  /**
   * Helper method to get nested object values using dot notation
   * Handles both string and object types for backward compatibility
   */
  private static getNestedValue(
    obj: Record<string, unknown>,
    path: string,
  ): unknown {
    const keys = path.split(".");
    let current: unknown = obj;

    for (let i = 0; i < keys.length; i++) {
      const key: string = keys[i] || "";

      if (!current || !key || typeof current !== "object" || current === null) {
        return undefined;
      }

      const currentObj = current as Record<string, unknown>;
      if (currentObj[key] === undefined) {
        return undefined;
      }

      current = currentObj[key];

      // If we hit a string and there are more keys to traverse, we can't continue
      if (typeof current === "string" && i < keys.length - 1) {
        return undefined;
      }
    }

    return current;
  }

  /**
   * Replaces partials like {{> partialName}} with provided partial content
   */
  static injectPartials(
    template: string,
    partials: Record<string, string>,
  ): string {
    let result = template;
    for (const [partialName, partialContent] of Object.entries(partials)) {
      const partialRegex = new RegExp(
        `\\{\\{>\\s*${partialName}\\s*\\}\\}`,
        "g",
      );
      result = result.replace(partialRegex, partialContent);
    }
    return result;
  }
}

/**
 * Retrieves a static email template file from application memory cache or disk.
 * Uses centralized CacheManager for automatic eviction and TTL management.
 */
async function getStaticEmailFile(filePath: string): Promise<string> {
  const config = getEmailConfig();
  const cache = getTemplateCache();

  // 1) Check cache
  const cachedContent = cache.get(filePath);
  if (cachedContent !== undefined) {
    // console.info(`[TemplateCache] HIT: ${filePath}`);
    return cachedContent;
  }

  // 2) Disk read and populate cache (automatic eviction and TTL handled by CacheManager)
  try {
    const content = await fs.readFile(filePath, "utf8");
    // console.info(`[TemplateCache] MISS: ${filePath}`);

    // Template size validation
    if (content.length > config.MAX_TEMPLATE_SIZE) {
      throw new Error(`Template too large: ${content.length} bytes`);
    }

    // Cache automatically handles eviction when full and TTL expiration
    cache.set(filePath, content);
    // console.info(`[TemplateCache] SET: ${filePath}`);
    return content;
  } catch {
    // console.error(`[TemplateCache] File not found: ${filePath}`, error);
    throw new Error(`Email template file not found: ${filePath}`);
  }
}

/**
 * Generates a deterministic Content-ID token for an inline asset.
 * Do NOT include the "cid:" URI scheme in the return value; the HTML should reference it as src="cid:<contentId>".
 */
function generateContentId(
  seed: string,
  filename: string,
  domain: string,
  index: number = 0,
): string {
  // Create a simple hash of seed + filename + index
  let hash = 0;
  const str = `${seed}|${filename}|${index}`;

  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }

  // Use first 8 chars of hex representation for brevity
  const hex = Math.abs(hash).toString(16).padStart(8, "0").slice(0, 8);
  // Return only the token, Nodemailer will set this as the Content-ID header value
  return `${filename}-${hex}@${domain}`;
}

/**
 * @private
 * Loads all required email templates (base, components, content).
 */
async function loadAllTemplates(
  templateFolder: string,
  contentFileName: string,
): Promise<{
  baseTemplate: string;
  logoTemplate: string;
  salutationTemplate: string;
  signoffTemplate: string;
  footerTemplate: string;
  contentTemplate: string;
}> {
  const validatedContentFileName = validateAndResolvePath(
    `contents/${contentFileName}.html`,
    templateFolder,
  );

  const [
    baseTemplate,
    logoTemplate,
    salutationTemplate,
    signoffTemplate,
    footerTemplate,
    contentTemplate,
  ] = await Promise.all([
    getStaticEmailFile(path.join(templateFolder, "base.html")),
    getStaticEmailFile(path.join(templateFolder, "components", "logo.html")),
    getStaticEmailFile(
      path.join(templateFolder, "components", "salutation.html"),
    ),
    getStaticEmailFile(path.join(templateFolder, "components", "signoff.html")),
    getStaticEmailFile(path.join(templateFolder, "components", "footer.html")),
    getStaticEmailFile(validatedContentFileName),
  ]);

  return {
    baseTemplate,
    logoTemplate,
    salutationTemplate,
    signoffTemplate,
    footerTemplate,
    contentTemplate,
  };
}

/**
 * @private
 * Assembles the final HTML by rendering components, injecting them into the base template,
 * and applying CSS variables and cleaning up placeholders.
 */
function assembleAndRenderHtml(
  templates: Awaited<ReturnType<typeof loadAllTemplates>>,
  template: emailTemplate,
  config: ReturnType<typeof getEmailConfig>,
  theme?: Theme,
): string {
  // 1. First, inject the partial templates (without rendering) into the base template
  const partialsToInject = {
    logo: templates.logoTemplate,
    salutation: templates.salutationTemplate,
    content: templates.contentTemplate,
    signoff: templates.signoffTemplate,
    footer: templates.footerTemplate,
  };

  // 2. Replace partial references in base template with the actual template content
  const htmlWithPartials = SimpleTemplateEngine.injectPartials(
    templates.baseTemplate,
    partialsToInject,
  );

  // 3. Compile the entire template (including partials) with conditionals support
  const compiledTemplate =
    SimpleTemplateEngine.compileWithConditionals(htmlWithPartials);

  // 4. Flatten body object to make template variables available at top level
  // If body is an object, spread its properties; if string, keep as is
  const flattenedTemplate = {
    ...template,
    ...(typeof template.body === "object" && template.body !== null
      ? template.body
      : {}),
  };

  // 5. Render the entire template using the flattened template data
  let html = compiledTemplate(flattenedTemplate);

  // 6. Apply CSS variable replacement using utils function
  const cssVars = theme ? getCSSVariables(theme) : config.cssVariables || {};
  if (Object.keys(cssVars).length > 0) {
    html = replaceCssVariables(cssVars, html);
  }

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
  messageIdDomain: string,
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
    const escaped = filename.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
    const re = new RegExp(`(src=["'])cid:${escaped}(["'])`, "gi");
    processedHtml = processedHtml.replace(re, `$1cid:${cid}$2`);
  }

  const inline = Array.from(cidMap.entries()).map(([filename, contentId]) => ({
    filename,
    contentId,
  }));

  return { processedHtml, inline };
}

/**
 * Renders an email template with placeholders and handles inline asset CIDs
 * Base templates expect: {{content}}, {{salutation}}, {{signoff}}, {{> logo}}, {{> footer}}.
 * Components expect: logo={{logoSrc}}, salutation={{firstname}} {{surname}}, etc.
 *
 * @param template - The email template data validated against emailTemplateSchema
 * @param contentFileName - The name of the content template file (without .html extension)
 * @param options - Additional rendering options
 */
export const renderEmailTemplateProcessor = async (
  contentFileName: string,
  template: emailTemplate,
  options: {
    messageIdSeed?: string;
    messageIdDomain?: string;
    theme?: Theme;
  } = {},
): Promise<{
  html: string;
  text: string;
  inline: Array<{
    contentId: string;
    filename: string;
    content?: string | Buffer;
    contentType?: string;
  }>;
}> => {
  const { messageIdSeed = "default-seed" } = options;
  const config = getEmailConfig();

  let validatedTemplate: emailTemplate;
  try {
    validatedTemplate = emailTemplateSchema.parse(template);
  } catch (error) {
    throw new Error(
      `Template validation failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }

  const templateFolder =
    config.templateFolderPath || path.resolve(__dirname, "..", "templates");

  // 1. Load all templates
  const templates = await loadAllTemplates(templateFolder, contentFileName);

  // 2. Assemble the raw HTML directly with validated template
  const rawHtml = assembleAndRenderHtml(
    templates,
    validatedTemplate,
    config,
    options.theme,
  );

  // 3. Process CIDs for inline assets
  const domain = String(
    options.messageIdDomain ||
      config.transporterOptions?.messageIdDomain ||
      "localhost",
  );
  const { processedHtml, inline } = processCids(rawHtml, messageIdSeed, domain);

  // Helper to guess MIME type from filename extension for inline attachments
  const guessContentType = (filename: string): string | undefined => {
    const ext = path.extname(filename).toLowerCase();
    switch (ext) {
      case ".png":
        return "image/png";
      case ".jpg":
      case ".jpeg":
        return "image/jpeg";
      case ".gif":
        return "image/gif";
      case ".svg":
        return "image/svg+xml";
      case ".webp":
        return "image/webp";
      case ".bmp":
        return "image/bmp";
      case ".ico":
        return "image/x-icon";
      default:
        return undefined;
    }
  };

  // Enrich inline list with best-effort contentType so senders can attach with correct MIME
  const inlineWithTypes = inline.map(({ filename, contentId }) => ({
    filename,
    contentId,
    contentType: guessContentType(filename),
  }));

  // 4. Generate plain text version
  const text = htmlToText(processedHtml, {
    ...(config?.transporterOptions?.htmlToTextOptions || {}),
    wordwrap: config?.transporterOptions?.htmlToTextOptions?.wordwrap ?? 130,
  });

  // 5. Return final result
  return {
    html: processedHtml,
    text,
    inline: inlineWithTypes,
  };
};

// Export the renderEmailTemplate function as the default export
export default renderEmailTemplateProcessor;
