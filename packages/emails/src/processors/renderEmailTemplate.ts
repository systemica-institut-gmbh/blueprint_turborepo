// import fs from "fs/promises";
// import path from "path";
// import { htmlToText } from "html-to-text";
// import { type smtpTemplate } from "../interfaces/email";
// import type { brandingData } from "../interfaces";
// import { getConfig } from "../configs";

// const CACHE_DEBUG = String(process.env.EMAIL_TEMPLATE_CACHE_DEBUG || "").toLowerCase() === "true";
// const MAX_CACHE_SIZE = 30; // Maximum number of templates to cache

// /**
//  * Simple LRU (Least Recently Used) cache implementation
//  */
// class lruCache<T> {
//   private cache: Map<string, { value: T; timestamp: number }>;
//   private maxSize: number;
//   private hits: number = 0;
//   private misses: number = 0;

//   constructor(maxSize: number) {
//     this.maxSize = maxSize;
//     this.cache = new Map();
//   }

//   get size(): number {
//     return this.cache.size;
//   }

//   get hitRatio(): number {
//     const total = this.hits + this.misses;
//     return total > 0 ? this.hits / total : 0;
//   }

//   has(key: string): boolean {
//     const hasKey = this.cache.has(key);
//     if (hasKey) {
//       // Update the timestamp to mark as recently used
//       const value = this.cache.get(key)!;
//       this.cache.delete(key);
//       this.cache.set(key, { ...value, timestamp: Date.now() });
//       this.hits++;
//     } else {
//       this.misses++;
//     }
//     return hasKey;
//   }

//   get(key: string): T | undefined {
//     if (this.cache.has(key)) {
//       // Update the timestamp to mark as recently used
//       const value = this.cache.get(key)!;
//       this.cache.delete(key);
//       this.cache.set(key, { ...value, timestamp: Date.now() });
//       this.hits++;
//       return value.value;
//     }
//     this.misses++;
//     return undefined;
//   }

//   set(key: string, value: T): void {
//     // If key already exists, remove it first to update the insertion order
//     if (this.cache.has(key)) {
//       this.cache.delete(key);
//     } 
//     // If cache is full, remove the least recently used item
//     else if (this.cache.size >= this.maxSize) {
//       const oldestKey = this.cache.keys().next().value;
//       if (oldestKey) {
//         this.cache.delete(oldestKey);
//       }
//     }
//     this.cache.set(key, { value, timestamp: Date.now() });
//   }

//   delete(key: string): boolean {
//     return this.cache.delete(key);
//   }

//   clear(): void {
//     this.cache.clear();
//     this.hits = 0;
//     this.misses = 0;
//   }

//   keys(): IterableIterator<string> {
//     return this.cache.keys();
//   }
// }

// // Initialize caches with LRU behavior
// const staticEmailCache = new lruCache<string>(MAX_CACHE_SIZE);
// const compiledTemplateCache = new lruCache<(data: any) => string>(MAX_CACHE_SIZE);

// /**
//  * Simple template engine using native string replacement
//  */
// class SimpleTemplateEngine {
//   /**
//    * Replaces {{variable}} placeholders with actual values
//    */
//   static compile(template: string): (data: Record<string, any>) => string {
//     return (data: Record<string, any>) => {
//       return template.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
//         const trimmedKey = key.trim();
//         return String(data[trimmedKey] !== undefined ? data[trimmedKey] : match);
//       });
//     };
//   }

//   /**
//    * Replaces partials like {{> partialName}} with provided partial content
//    */
//   static injectPartials(template: string, partials: Record<string, string>): string {
//     let result = template;
//     for (const [partialName, partialContent] of Object.entries(partials)) {
//       const partialRegex = new RegExp(`\\{\\{>\\s*${partialName}\\s*\\}\\}`, 'g');
//       result = result.replace(partialRegex, partialContent);
//     }
//     return result;
//   }

//   /**
//    * Escapes HTML characters to prevent XSS
//    */
//   static escapeHtml(unsafe: string): string {
//     return unsafe
//       .replace(/&/g, "&amp;")
//       .replace(/</g, "&lt;")
//       .replace(/>/g, "&gt;")
//       .replace(/"/g, "&quot;")
//       .replace(/'/g, "&#039;");
//   }

//   /**
//    * Safe replacement that escapes values by default
//    */
//   static compileSafe(template: string): (data: Record<string, any>) => string {
//     return (data: Record<string, any>) => {
//       return template.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
//         const trimmedKey = key.trim();
//         const value = data[trimmedKey];
//         if (value === undefined || value === null) return match;
//         return this.escapeHtml(String(value));
//       });
//     };
//   }

//   /**
//    * Unsafe replacement for HTML content (use only for trusted content)
//    */
//   static compileUnsafe(template: string): (data: Record<string, any>) => string {
//     return (data: Record<string, any>) => {
//       return template.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
//         const trimmedKey = key.trim();
//         return String(data[trimmedKey] !== undefined ? data[trimmedKey] : match);
//       });
//     };
//   }
// }

// /**
//  * Retrieves a static email template file from application memory cache or disk.
//  * Caches the RAW file contents (no rendering substitutions) to in-memory cache only.
//  */
// async function getStaticEmailFile(filePath: string, useCache: boolean = true): Promise<string> {
//   const config = getConfig();
//   const MAX_TEMPLATE_SIZE = config.maxTemplateSize || (1024 * 1024); // Default 1MB
  
//   if (!useCache) {
//     // Bypass memory cache, do not populate cache either
//     try {
//       if (CACHE_DEBUG) console.info(`[TplCache] BYPASS read: ${filePath}`);
//       const content = await fs.readFile(filePath, "utf8");
      
//       // Template size validation
//       if (content.length > MAX_TEMPLATE_SIZE) {
//         throw new Error(`Template too large: ${content.length} bytes`);
//       }
      
//       return content;
//     } catch (error) {
//       if (CACHE_DEBUG) console.error(`[TplCache] File not found: ${filePath}`, error);
//       throw new Error(`Email template file not found: ${filePath}`);
//     }
//   }
//   // 1) In-memory cache
//   if (staticEmailCache.has(filePath)) {
//     if (CACHE_DEBUG) console.info(`[TplCache] HIT memory: ${filePath}`);
//     return staticEmailCache.get(filePath)!;
//   }

//   // 2) Disk read and populate memory cache
//   try {
//     const content = await fs.readFile(filePath, "utf8");
//     if (CACHE_DEBUG) console.info(`[TplCache] MISS -> disk: ${filePath}`);
    
//     // Template size validation
//     if (content.length > MAX_TEMPLATE_SIZE) {
//       throw new Error(`Template too large: ${content.length} bytes`);
//     }
    
//     // Cache eviction: Remove oldest entry if cache is full
//     if (staticEmailCache.size >= MAX_CACHE_SIZE) {
//       const firstKey = staticEmailCache.keys().next().value;
//       if (firstKey) {
//         staticEmailCache.delete(firstKey);
//       }
//     }
    
//     staticEmailCache.set(filePath, content);
//     return content;
//   } catch (error) {
//     if (CACHE_DEBUG) console.error(`[TplCache] File not found: ${filePath}`, error);
//     throw new Error(`Email template file not found: ${filePath}`);
//   }
// }

// /**
//  * Clears the static email template cache.
//  * @param forceClear - If true, forces clearing the cache even if in production (default: false)
//  */
// export function clearEmailCache(forceClear: boolean = false): void {
//   if (process.env.NODE_ENV !== 'production' || forceClear) {
//     staticEmailCache.clear();
//     compiledTemplateCache.clear();
//   }
// }

// /**
//  * Snapshot current cache state for diagnostics.
//  * Returns memory cache keys.
//  */
// export async function getEmailTemplateCacheSnapshot(): Promise<{
//   memoryKeys: string[];
//   compiledTemplateCount: number;
// }> {
//   const memoryKeys = Array.from(staticEmailCache.keys());
//   const compiledTemplateCount = compiledTemplateCache.size;
//   return { memoryKeys, compiledTemplateCount };
// }

// /**
//  * Generates a deterministic Content-ID token for an inline asset.
//  * Do NOT include the "cid:" URI scheme in the return value; the HTML should reference it as src="cid:<contentId>".
//  */
// function generateContentId(seed: string, filename: string, domain: string, index: number = 0): string {
//   // Create a simple hash of seed + filename + index
//   let hash = 0;
//   const str = `${seed}|${filename}|${index}`;

//   for (let i = 0; i < str.length; i++) {
//     const char = str.charCodeAt(i);
//     hash = ((hash << 5) - hash) + char;
//     hash = hash & hash; // Convert to 32bit integer
//   }

//   // Use first 8 chars of hex representation for brevity
//   const hex = Math.abs(hash).toString(16).padStart(8, '0').slice(0, 8);
//   // Return only the token, Nodemailer will set this as the Content-ID header value
//   return `${filename}-${hex}@${domain}`;
// }

// /**
//  * @private
//  * Loads all required email templates (base, components, content) with fallback logic.
//  */
// async function loadAllTemplates(
//   templateFolder: string,
//   fallbackTemplateFolder: string,
//   contentFileName: string,
//   useCache: boolean
// ): Promise<{
//   baseTemplate: string;
//   headerTemplate: string;
//   greetingTemplate: string;
//   closingTemplate: string;
//   footerTemplate: string;
//   contentTemplate: string;
// }> {
//   // Security: Sanitize contentFileName to prevent path traversal attacks.
//   // It should be a simple name, not a path.
//   const sanitized = path.basename(contentFileName);
//   if (sanitized !== contentFileName || 
//       sanitized.includes('..') || 
//       sanitized.includes('%') || 
//       !/^[a-zA-Z0-9_-]+$/.test(sanitized)) {
//     throw new Error(`Invalid contentFileName: ${contentFileName}`);
//   }

//   const loadTemplateWithFallback = async (primaryPath: string, fallbackPath: string): Promise<string> => {
//     try {
//       return await getStaticEmailFile(primaryPath, useCache);
//     } catch (primaryError) {
//       try {
//         return await getStaticEmailFile(fallbackPath, useCache);
//       } catch (fallbackError) {
//         throw primaryError;
//       }
//     }
//   };

//   const [baseTemplate, headerTemplate, greetingTemplate, closingTemplate, footerTemplate, contentTemplate] = await Promise.all([
//     loadTemplateWithFallback(path.join(templateFolder, "base.html"), path.join(fallbackTemplateFolder, "base.html")),
//     loadTemplateWithFallback(path.join(templateFolder, "components", "header.html"), path.join(fallbackTemplateFolder, "components", "header.html")),
//     loadTemplateWithFallback(path.join(templateFolder, "components", "greeting.html"), path.join(fallbackTemplateFolder, "components", "greeting.html")),
//     loadTemplateWithFallback(path.join(templateFolder, "components", "closing.html"), path.join(fallbackTemplateFolder, "components", "closing.html")),
//     loadTemplateWithFallback(path.join(templateFolder, "components", "footer.html"), path.join(fallbackTemplateFolder, "components", "footer.html")),
//     loadTemplateWithFallback(path.join(templateFolder, "contents", `${contentFileName}.html`), path.join(fallbackTemplateFolder, "contents", `${contentFileName}.html`)),
//   ]);

//   return { baseTemplate, headerTemplate, greetingTemplate, closingTemplate, footerTemplate, contentTemplate };
// }

// /**
//  * @private
//  * Merges configuration, branding overrides, and template data into structured objects for rendering.
//  */
// function prepareTemplateData(
//   config: ReturnType<typeof getConfig>,
//   template: smtpTemplate,
//   brandingOverrides?: brandingData
// ): {
//   headerData: Record<string, any>;
//   footerData: Record<string, any>;
//   closingData: Record<string, any>;
//   baseData: Record<string, any>;
//   greetingsData: Record<string, any>;
//   contentData: Record<string, any>;
// } {
//   const branding = {
//     ...config.headerData,
//     ...config.footerData,
//     ...config.closingData,
//     ...(brandingOverrides || {})
//   };

//   const headerData = {
//     ...(config.headerData || {}),
//     ...(branding.logoSrc !== undefined ? { logoSrc: branding.logoSrc } : {}),
//     ...(branding.logoHref !== undefined ? { logoHref: branding.logoHref } : {}),
//     ...(branding.logoAlt !== undefined ? { logoAlt: branding.logoAlt } : {})
//   };
//   const footerData = {
//     ...(config.footerData || {}),
//     ...(branding.senderFooterName !== undefined ? { senderFooterName: branding.senderFooterName } : {}),
//     ...(branding.senderStreetAddress !== undefined ? { senderStreetAddress: branding.senderStreetAddress } : {}),
//     ...(branding.senderPlace !== undefined ? { senderPlace: branding.senderPlace } : {}),
//     ...(branding.senderPostCode !== undefined ? { senderPostCode: branding.senderPostCode } : {}),
//     ...(branding.senderVatOrTaxId !== undefined ? { senderVatOrTaxId: branding.senderVatOrTaxId } : {}),
//     ...(branding.senderTelephone !== undefined ? { senderTelephone: branding.senderTelephone } : {}),
//     ...(branding.senderEmailAddress !== undefined ? { senderEmailAddress: branding.senderEmailAddress } : {}),
//     ...(branding.senderWebAddress !== undefined ? { senderWebAddress: branding.senderWebAddress } : {})
//   };
//   const closingData = {
//     ...(config.closingData || {}),
//     ...(branding.senderClosingName !== undefined ? { senderClosingName: branding.senderClosingName } : {})
//   };

//   return {
//     headerData,
//     footerData,
//     closingData,
//     baseData: template.baseData || {},
//     greetingsData: template.greetingsData || {},
//     contentData: template.contentData || {},
//   };
// }

// /**
//  * @private
//  * Assembles the final HTML by rendering components, injecting them into the base template,
//  * and applying CSS variables and cleaning up placeholders.
//  */
// function assembleAndRenderHtml(
//   templates: Awaited<ReturnType<typeof loadAllTemplates>>,
//   data: ReturnType<typeof prepareTemplateData>,
//   config: ReturnType<typeof getConfig>
// ): string {
//   // 1. First, render all partial templates with their respective data
//   const renderedPartials = {
//     logo: SimpleTemplateEngine.compileUnsafe(templates.headerTemplate)(data.headerData),
//     greeting: SimpleTemplateEngine.compileUnsafe(templates.greetingTemplate)(data.greetingsData),
//     content: SimpleTemplateEngine.compileUnsafe(templates.contentTemplate)(data.contentData),
//     closing: SimpleTemplateEngine.compileUnsafe(templates.closingTemplate)(data.closingData),
//     footer: SimpleTemplateEngine.compileUnsafe(templates.footerTemplate)(data.footerData),
//   };

//   // 2. Replace partial references in base template with rendered content
//   let htmlWithPartials = SimpleTemplateEngine.injectPartials(templates.baseTemplate, renderedPartials);

//   // 3. Compile and cache the base template function
//   let compiledBaseTemplate = compiledTemplateCache.get(templates.baseTemplate);
//   if (!compiledBaseTemplate) {
//     compiledBaseTemplate = SimpleTemplateEngine.compileUnsafe(htmlWithPartials);
    
//     // Cache eviction: Remove oldest entry if cache is full
//     if (compiledTemplateCache.size >= MAX_CACHE_SIZE) {
//       const firstKey = compiledTemplateCache.keys().next().value;
//       if (firstKey) {
//         compiledTemplateCache.delete(firstKey);
//       }
//     }
    
//     compiledTemplateCache.set(templates.baseTemplate, compiledBaseTemplate);
//   }

//   // 4. Merge all data sources into a single context for rendering
//   const fullContext = {
//     ...data.baseData,
//     ...data.headerData,
//     ...data.greetingsData,
//     ...data.contentData,
//     ...data.closingData,
//     ...data.footerData,
//   };

//   // 5. Render the template using native string replacement
//   let html = compiledBaseTemplate(fullContext);

//   // 6. Apply CSS variable replacement
//   const cssVars = config.cssVariables || {};
//   Object.entries(cssVars).forEach(([key, value]) => {
//     if (typeof value !== 'string') return;

//     // Security: Sanitize CSS values to prevent XSS
//     if (/[<>]/.test(value)) {
//       console.warn(`[Security] Potentially unsafe HTML characters in CSS value for key "${key}". Skipping replacement.`);
//       return;
//     }
//     if (/url\s*\(\s*['"]?\s*javascript:/i.test(value)) {
//       console.warn(`[Security] Potentially unsafe "javascript:" URL in CSS value for key "${key}". Skipping replacement.`);
//       return;
//     }

//     const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
//     const pattern = new RegExp(`var\\(${escapedKey}\\)`, 'g');
//     html = html.replace(pattern, value);
//   });

//   return html;
// }

// /**
//  * @private
//  * Processes an HTML string to find all `cid:` references, generates deterministic Content-IDs,
//  * and replaces the references in the HTML.
//  */
// function processCids(
//   html: string,
//   messageIdSeed: string,
//   messageIdDomain: string
// ): {
//   processedHtml: string;
//   inline: Array<{ filename: string; contentId: string }>;
// } {
//   const cidMap = new Map<string, string>();
//   const seed = messageIdSeed;
//   const domain = messageIdDomain;
  
//   const cidPattern = /(src=["'])cid:([^"']+)(["'])/gi;
//   let match;
//   let index = 0;
  
//   // First pass: collect all unique cid references (filenames)
//   while ((match = cidPattern.exec(html)) !== null) {
//     const filename = match[2];
//     if (filename && !cidMap.has(filename)) {
//       cidMap.set(filename, generateContentId(seed, filename, domain, index++));
//     }
//   }
  
//   // Second pass: replace cid: references with the generated deterministic Content-IDs
//   let processedHtml = html;
//   for (const [filename, cid] of cidMap.entries()) {
//     const escaped = filename.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
//     const re = new RegExp(`(src=["'])cid:${escaped}(["'])`, 'gi');
//     processedHtml = processedHtml.replace(re, `$1cid:${cid}$2`);
//   }

//   const inline = Array.from(cidMap.entries()).map(([filename, contentId]) => ({ filename, contentId }));

//   return { processedHtml, inline };
// }

// /**
//  * Renders an email template with placeholders and handles inline asset CIDs
//  * Base templates expect: {{content}}, {{greeting}}, {{closing}}, {{> logo}}, {{> footer}}.
//  * Components expect: header={{logoSrc}}, greeting={{greetingText}}, etc.
//  */
// export const renderEmailTemplateProcessor = async (
//   template: smtpTemplate,
//   options: { 
//     disableTemplateCache?: boolean; 
//     messageIdSeed?: string;
//     messageIdDomain?: string;
//     brandingOverrides?: brandingData;
//   } = {}
// ): Promise<{ 
//   html: string; 
//   text: string; 
//   inline: Array<{ contentId: string; filename: string; content?: string | Buffer; contentType?: string }>
// }> => {
//   const { disableTemplateCache = false, messageIdSeed = "default-seed" } = options;
//   const config = getConfig();
  
//   if (disableTemplateCache) clearEmailCache(true);

//   const templateFolder = config.templateFolderPath || path.resolve(__dirname, "..", "templates");
//   const fallbackTemplateFolder = path.resolve(__dirname, "..", "templates");
//   const useCache = !disableTemplateCache;

//   // 1. Load all templates
//   const templates = await loadAllTemplates(templateFolder, fallbackTemplateFolder, template.contentFileName, useCache);

//   // 2. Prepare all data for rendering
//   const data = prepareTemplateData(config, template, options.brandingOverrides);

//   // 3. Assemble the raw HTML
//   const rawHtml = assembleAndRenderHtml(templates, data, config);

//   // 4. Process CIDs for inline assets
//   const domain = String(options.messageIdDomain || config.messageIdDomain || "localhost");
//   const { processedHtml, inline } = processCids(rawHtml, messageIdSeed, domain);

//   // Helper to guess MIME type from filename extension for inline attachments
//   const guessContentType = (filename: string): string | undefined => {
//     const ext = path.extname(filename).toLowerCase();
//     switch (ext) {
//       case '.png': return 'image/png';
//       case '.jpg':
//       case '.jpeg': return 'image/jpeg';
//       case '.gif': return 'image/gif';
//       case '.svg': return 'image/svg+xml';
//       case '.webp': return 'image/webp';
//       case '.bmp': return 'image/bmp';
//       case '.ico': return 'image/x-icon';
//       default: return undefined;
//     }
//   };

//   // Enrich inline list with best-effort contentType so senders can attach with correct MIME
//   const inlineWithTypes = inline.map(({ filename, contentId }) => ({
//     filename,
//     contentId,
//     contentType: guessContentType(filename),
//   }));

//   // 5. Generate plain text version
//   const text = htmlToText(processedHtml, {
//     ...(config.htmlToTextOptions || {}),
//     wordwrap: config.htmlToTextOptions?.wordwrap === true
//       ? 130
//       : config.htmlToTextOptions?.wordwrap ?? 130,
//   });

//   // 6. Return final result
//   return { 
//     html: processedHtml, 
//     text, 
//     inline: inlineWithTypes 
//   };
// };

// // Export the renderEmailTemplate function as the default export
// export default renderEmailTemplateProcessor;

import fs from "fs/promises";
import path from "path";
import { htmlToText } from "html-to-text";
import { type smtpTemplate } from "../interfaces/email";
import type { brandingData } from "../interfaces";
import { getConfig } from "../configs";

const CACHE_DEBUG = String(process.env.EMAIL_TEMPLATE_CACHE_DEBUG || "").toLowerCase() === "true";
const MAX_CACHE_SIZE = 30; // Maximum number of templates to cache

/**
 * Corrected LRU (Least Recently Used) cache implementation
 */
class LRUCache<T> {
  private cache: Map<string, { value: T; timestamp: number }>;
  private maxSize: number;
  private hits: number = 0;
  private misses: number = 0;

  constructor(maxSize: number) {
    this.maxSize = maxSize;
    this.cache = new Map();
  }

  get size(): number {
    return this.cache.size;
  }

  get hitRatio(): number {
    const total = this.hits + this.misses;
    return total > 0 ? this.hits / total : 0;
  }

  getStats(): { size: number; maxSize: number; hits: number; misses: number; hitRatio: number; keys: string[] } {
    return {
      size: this.size,
      maxSize: this.maxSize,
      hits: this.hits,
      misses: this.misses,
      hitRatio: this.hitRatio,
      keys: Array.from(this.cache.keys())
    };
  }

  has(key: string): boolean {
    // Read-only operation - doesn't modify cache order
    return this.cache.has(key);
  }

  get(key: string): T | undefined {
    if (this.cache.has(key)) {
      // Move to end (most recently used) by removing and re-adding
      const value = this.cache.get(key)!;
      this.cache.delete(key);
      this.cache.set(key, value);
      this.hits++;
      
      if (CACHE_DEBUG) console.info(`[LRUCache] HIT: ${key}`);
      return value.value;
    }
    this.misses++;
    
    if (CACHE_DEBUG) console.info(`[LRUCache] MISS: ${key}`);
    return undefined;
  }

  set(key: string, value: T): void {
    if (this.cache.has(key)) {
      // Update existing - remove first to update position
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      // Remove least recently used (first item in Map)
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        if (CACHE_DEBUG) console.info(`[LRUCache] EVICTING: ${firstKey}`);
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, { value, timestamp: Date.now() });
    
    if (CACHE_DEBUG) {
      console.info(`[LRUCache] SET: ${key}, size: ${this.cache.size}/${this.maxSize}`);
    }
  }

  delete(key: string): boolean {
    const deleted = this.cache.delete(key);
    if (deleted && CACHE_DEBUG) console.info(`[LRUCache] DELETED: ${key}`);
    return deleted;
  }

  clear(): void {
    if (CACHE_DEBUG) console.info(`[LRUCache] CLEARED (was ${this.cache.size} items)`);
    this.cache.clear();
    this.hits = 0;
    this.misses = 0;
  }

  keys(): string[] {
    return Array.from(this.cache.keys());
  }
}

// Initialize static email template cache with LRU behavior
const staticEmailCache = new LRUCache<string>(MAX_CACHE_SIZE);

/**
 * Simple template engine using native string replacement
 */
class SimpleTemplateEngine {
  /**
   * Replaces {{variable}} placeholders with actual values
   */
  static compile(template: string): (data: Record<string, any>) => string {
    return (data: Record<string, any>) => {
      return template.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
        const trimmedKey = key.trim();
        return String(data[trimmedKey] !== undefined ? data[trimmedKey] : match);
      });
    };
  }

  /**
   * Replaces partials like {{> partialName}} with provided partial content
   */
  static injectPartials(template: string, partials: Record<string, string>): string {
    let result = template;
    for (const [partialName, partialContent] of Object.entries(partials)) {
      const partialRegex = new RegExp(`\\{\\{>\\s*${partialName}\\s*\\}\\}`, 'g');
      result = result.replace(partialRegex, partialContent);
    }
    return result;
  }

  /**
   * Escapes HTML characters to prevent XSS
   */
  static escapeHtml(unsafe: string): string {
    return unsafe
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /**
   * Safe replacement that escapes values by default
   */
  static compileSafe(template: string): (data: Record<string, any>) => string {
    return (data: Record<string, any>) => {
      return template.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
        const trimmedKey = key.trim();
        const value = data[trimmedKey];
        if (value === undefined || value === null) return match;
        return this.escapeHtml(String(value));
      });
    };
  }

  /**
   * Unsafe replacement for HTML content (use only for trusted content)
   */
  static compileUnsafe(template: string): (data: Record<string, any>) => string {
    return (data: Record<string, any>) => {
      return template.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
        const trimmedKey = key.trim();
        return String(data[trimmedKey] !== undefined ? data[trimmedKey] : match);
      });
    };
  }
}

/**
 * Retrieves a static email template file from application memory cache or disk.
 * Uses LRU cache for automatic eviction.
 */
async function getStaticEmailFile(filePath: string, useCache: boolean = true): Promise<string> {
  const config = getConfig();
  const MAX_TEMPLATE_SIZE = config.maxTemplateSize || (1024 * 1024); // Default 1MB
  
  if (!useCache) {
    // Bypass memory cache, do not populate cache either
    try {
      if (CACHE_DEBUG) console.info(`[TplCache] BYPASS read: ${filePath}`);
      const content = await fs.readFile(filePath, "utf8");
      
      // Template size validation
      if (content.length > MAX_TEMPLATE_SIZE) {
        throw new Error(`Template too large: ${content.length} bytes`);
      }
      
      return content;
    } catch (error) {
      if (CACHE_DEBUG) console.error(`[TplCache] File not found: ${filePath}`, error);
      throw new Error(`Email template file not found: ${filePath}`);
    }
  }
  
  // 1) Check LRU cache (automatically updates recency on hit)
  const cachedContent = staticEmailCache.get(filePath);
  if (cachedContent !== undefined) {
    return cachedContent;
  }

  // 2) Disk read and populate LRU cache (automatic eviction handled by set())
  try {
    const content = await fs.readFile(filePath, "utf8");
    if (CACHE_DEBUG) console.info(`[TplCache] MISS -> disk: ${filePath}`);
    
    // Template size validation
    if (content.length > MAX_TEMPLATE_SIZE) {
      throw new Error(`Template too large: ${content.length} bytes`);
    }
    
    // LRU cache automatically handles eviction when full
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
  }
}

/**
 * Snapshot current cache state for diagnostics.
 * Returns memory cache keys and statistics.
 */
export async function getEmailTemplateCacheSnapshot(): Promise<{
  memoryKeys: string[];
  staticCacheStats: { size: number; maxSize: number; hits: number; misses: number; hitRatio: number };
}> {
  return {
    memoryKeys: staticEmailCache.keys(),
    staticCacheStats: staticEmailCache.getStats(),
  };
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
  if (sanitized !== contentFileName || 
      sanitized.includes('..') || 
      sanitized.includes('%') || 
      !/^[a-zA-Z0-9_-]+$/.test(sanitized)) {
    throw new Error(`Invalid contentFileName: ${contentFileName}`);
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
    ...(branding.senderVatOrTaxId !== undefined ? { vasenderVatOrTaxIdtId: branding.senderVatOrTaxId } : {}),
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
  // 1. First, render all partial templates with their respective data
  const renderedPartials = {
    logo: SimpleTemplateEngine.compileUnsafe(templates.headerTemplate)(data.headerData),
    greeting: SimpleTemplateEngine.compileUnsafe(templates.greetingTemplate)(data.greetingsData),
    content: SimpleTemplateEngine.compileUnsafe(templates.contentTemplate)(data.contentData),
    closing: SimpleTemplateEngine.compileUnsafe(templates.closingTemplate)(data.closingData),
    footer: SimpleTemplateEngine.compileUnsafe(templates.footerTemplate)(data.footerData),
  };

  // 2. Replace partial references in base template with rendered content
  let htmlWithPartials = SimpleTemplateEngine.injectPartials(templates.baseTemplate, renderedPartials);

  // 3. Compile the base template function directly without caching
  const compiledBaseTemplate = SimpleTemplateEngine.compileUnsafe(htmlWithPartials);

  // 4. Merge all data sources into a single context for rendering
  const fullContext = {
    ...data.baseData,
    ...data.headerData,
    ...data.greetingsData,
    ...data.contentData,
    ...data.closingData,
    ...data.footerData,
  };

  // 5. Render the template using native string replacement
  let html = compiledBaseTemplate(fullContext);

  // 6. Apply CSS variable replacement
  const cssVars = config.cssVariables || {};
  Object.entries(cssVars).forEach(([key, value]) => {
    if (typeof value !== 'string') return;

    // Security: Sanitize CSS values to prevent XSS
    if (/[<>]/.test(value)) {
      console.warn(`[Security] Potentially unsafe HTML characters in CSS value for key "${key}". Skipping replacement.`);
      return;
    }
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