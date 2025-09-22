import fs from "fs/promises";
import path from "path";
import sodium from "libsodium-wrappers";
import type {
  RenderPdfResult,
  CachedAsset,
  CreateProcessorParams,
} from "../interfaces";
import { validateTemplateParams } from "../schemas/validator";
import { getConfig } from "../configs";
import nunjucks from "nunjucks";
import {
  calculateInvoiceTotal,
  getTemplateName,
  validateAndResolvePath,
  validateTemplateContentFileName,
  cleanupExpiredEntries,
  evictLeastRecentlyUsed,
  replaceCssVariables,
} from "../utils";
import { addDays, formatIsoToDmy } from "@repo/zod-utils/date";
import { moneyDecimal } from "@repo/zod-utils/currency";

const templateFolder = path.resolve(__dirname, "..", "templates");

const env = nunjucks.configure(templateFolder, {
  autoescape: true,
});

// Add custom filters
env.addFilter("formatIsoToDmy", formatIsoToDmy);
env.addFilter("addDays", addDays);
env.addFilter("calculateInvoiceTotal", calculateInvoiceTotal);
env.addFilter("moneyDecimal", (amount: number, code?: string) => moneyDecimal(amount, code));

// Compiled-assets cache (LRU with TTL) keyed by { templateKey, versionHash }
const compiledAssetsCache: Map<string, CachedAsset> = new Map();

// In-flight dedupe: promise map to avoid double builds
const inFlightPromises: Map<
  string,
  Promise<{
    compiledSsr: string;
    compiledHeader?: string;
    compiledFooter?: string;
    compiledLogo?: string;
    combinedCss: string;
  }>
> = new Map();

/**
 * Validates template parameters using Zod schemas with comprehensive error handling
 * @param template - The template parameters to validate
 * @returns Validated template parameters with proper typing
 * @throws Error with detailed validation information
 */
export const validateAndParseTemplate = (template: unknown) => {
  try {
    const validatedTemplate = validateTemplateParams(template);
    return validatedTemplate;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Template validation failed:", errorMessage);
    throw new Error(`Template validation error: ${errorMessage}`);
  }
};

export const renderNunjucksTemplate = async (
  filePath: string,
  variables: object = {}
): Promise<{ html: string }> => {
  // Read the content of the template file
  const content = await fs.readFile(filePath, "utf8");

  // Render the template with the provided variables using the global nunjucks configuration
  const html = nunjucks.renderString(content, variables);

  return { html };
};

async function loadTemplateFile(
  filePath: string,
  label: string
): Promise<string> {
  try {
    const content = await fs.readFile(filePath, "utf8");
    console.info(`Loaded ${label}`);
    return content;
  } catch (err) {
    const errorMsg = `Error loading ${label}: ${err instanceof Error ? err.message : err}`;
    console.error(errorMsg);
    throw err;
  }
}

/**
 * Calculates version hash from file content and mtimes using libsodium
 * @param filePaths - Array of file paths to include in hash calculation
 * @param rootDir - The allowed root directory for path validation
 * @returns SHA hash string
 */
const calculateVersionHash = async (
  filePaths: string[],
  rootDir: string
): Promise<string> => {
  // Ensure libsodium is ready
  if (!sodium.ready) {
    await sodium.ready;
  }

  // Collect all data to hash
  let dataToHash = "";

  for (const filePath of filePaths) {
    try {
      // Validate and resolve the path securely
      const validatedPath = validateAndResolvePath(filePath, rootDir);

      const stats = await fs.stat(validatedPath);
      const content = await fs.readFile(validatedPath, "utf8");
      // Include both content and mtime in hash
      dataToHash += content + stats.mtime.getTime().toString();
    } catch (error) {
      // If file doesn't exist or path is invalid, include empty string
      dataToHash += "";
    }
  }

  // Use libsodium's generic hash (BLAKE2b) with 32-byte output (same as SHA-256)
  const dataBytes = sodium.from_string(dataToHash);
  const hashBytes = sodium.crypto_generichash(32, dataBytes);
  return sodium.to_hex(hashBytes);
};

/**
 * Gets or creates compiled assets for a template key and version hash
 * Implements in-flight dedupe to prevent duplicate work
 * @param templateKey - The template identifier
 * @param versionHash - SHA hash of content + header + footer + CSS
 * @param templateFolder - The folder containing template files
 * @param cssVariables - CSS custom properties from config
 * @returns Compiled assets object
 */
const getOrCreateCompiledAssets = async (
  templateKey: string,
  versionHash: string,
  templateFolder: string,
  cssVariables: Record<string, string> = {}
): Promise<{
  compiledSsr: string;
  compiledHeader?: string;
  compiledFooter?: string;
  compiledLogo?: string;
  combinedCss: string;
}> => {
  const cacheKey = `${templateKey}:${versionHash}`;

  // Clean up expired entries first
  cleanupExpiredEntries(compiledAssetsCache);

  // Check if already cached and not expired
  if (compiledAssetsCache.has(cacheKey)) {
    const cachedAsset = compiledAssetsCache.get(cacheKey)!;
    const now = Date.now();
    
    if (now <= cachedAsset.expiresAt) {
      // Update last accessed time for LRU
      cachedAsset.lastAccessed = now;
      console.info(
        JSON.stringify({
          templateKey,
          versionHash,
          cache: "hit",
          buildMs: 0,
        })
      );
      return cachedAsset.data;
    } else {
      // Entry is expired, remove it
      compiledAssetsCache.delete(cacheKey);
      console.info(`Cache entry expired and removed: ${cacheKey}`);
    }
  }

  // Check if already in-flight (in-flight dedupe)
  if (inFlightPromises.has(cacheKey)) {
    console.info(
      JSON.stringify({
        templateKey,
        versionHash,
        cache: "dedupe",
      })
    );
    return await inFlightPromises.get(cacheKey)!;
  }

  console.info(
    JSON.stringify({
      templateKey,
      versionHash,
      cache: "miss",
    })
  );

  // Create the promise for this build
  const buildPromise = buildCompiledAssets(
    cacheKey,
    templateFolder,
    cssVariables
  );

  // Store the promise to prevent duplicate builds
  inFlightPromises.set(cacheKey, buildPromise);

  try {
    const startTime = Date.now();
    const result = await buildPromise;
    const buildMs = Date.now() - startTime;

    console.info(
      JSON.stringify({
        templateKey,
        versionHash,
        cache: "rebuild",
        buildMs,
      })
    );

    return result;
  } finally {
    // Clean up the in-flight promise
    inFlightPromises.delete(cacheKey);
  }
};

/**
 * Builds compiled assets and caches them
 * @param cacheKey - The cache key for this build
 * @param templateFolder - The folder containing template files
 * @param cssVariables - CSS custom properties from config
 * @returns Compiled assets object
 */
const buildCompiledAssets = async (
  cacheKey: string,
  templateFolder: string,
  cssVariables: Record<string, string> = {}
): Promise<{
  compiledSsr: string;
  compiledHeader?: string;
  compiledFooter?: string;
  compiledLogo?: string;
  combinedCss: string;
}> => {
  // Clean up expired entries and evict LRU if needed
  const pdfConfig = getConfig();
  cleanupExpiredEntries(compiledAssetsCache);
  evictLeastRecentlyUsed(compiledAssetsCache, pdfConfig.CACHE.MAX_SIZE);

  // Load and compile assets with secure path validation
  const baseHtml = await loadTemplateFile(
    validateAndResolvePath("base.html", templateFolder),
    "base.html"
  );

  const headerHtml = await loadTemplateFile(
    validateAndResolvePath("components/header.html", templateFolder),
    "header.html"
  );

  const footerHtml = await loadTemplateFile(
    validateAndResolvePath("components/footer.html", templateFolder),
    "footer.html"
  );

  const styleCss = await loadTemplateFile(
    validateAndResolvePath("components/style.css", templateFolder),
    "style.css"
  );

  const logoHtml = await loadTemplateFile(
    validateAndResolvePath("components/logo.html", templateFolder),
    "logo.html"
  );

  // Convert cssVariables to :root CSS custom properties
  const cssVariablesString = replaceCssVariables(cssVariables);

  // Combine CSS variables with style CSS (simple merging)
  const combinedCss = cssVariablesString + styleCss;

  const compiledAssets = {
    compiledSsr: baseHtml,
    compiledHeader: headerHtml,
    compiledFooter: footerHtml,
    compiledLogo: logoHtml,
    combinedCss: combinedCss,
  };

  // Create cached asset with TTL
  const now = Date.now();
  const cachedAsset: CachedAsset = {
    data: compiledAssets,
    lastAccessed: now,
    createdAt: now,
    expiresAt: now + pdfConfig.CACHE.TTL_MS,
  };

  // Cache the compiled assets
  compiledAssetsCache.set(cacheKey, cachedAsset);

  return compiledAssets;
};

/**
 * Creates footer variations based on formData conditions
 * @param footerTemplate - The original footer template
 * @param formData - The form data containing conditions
 * @returns Object with full footer and footer without first-page-only components
 */
const createFooterVariations = (
  footerTemplate: string,
  formData: any,
  cssVariables: Record<string, string>
): { fullFooter: string; footerWithoutFirstPageComponents: string } => {
  let fullFooter = footerTemplate;
  let footerWithoutFirstPageComponents = footerTemplate;

  // Define first-page-only components based on formData conditions
  const firstPageOnlyComponents = [];

  // Add QR code if invoiceQrCode exists in formData
  if (formData?.sellerDetails?.invoiceQrCode) {
    firstPageOnlyComponents.push({
      pattern: /<div[^>]*class="qr-container"[^>]*>[\s\S]*?<\/div>/gi,
    });
  }

  // Add payment details if paymentMethod is present
  if (formData?.sellerDetails?.paymentMethod) {
    firstPageOnlyComponents.push({
      pattern: /<div[^>]*class="payment-details"[^>]*>[\s\S]*?<\/div>/gi,
    });
  }

  // Apply replacements to create footer without first-page-only components
  firstPageOnlyComponents.forEach(({ pattern }) => {
    footerWithoutFirstPageComponents = footerWithoutFirstPageComponents.replace(
      pattern,
      ""
    );
  });

  // Replace CSS variables with their actual values in both footer variations
  fullFooter = replaceCssVariables(cssVariables, fullFooter);
  footerWithoutFirstPageComponents = replaceCssVariables(
    cssVariables,
    footerWithoutFirstPageComponents
  );

  return {
    fullFooter,
    footerWithoutFirstPageComponents,
  };
};

/**
 * Generates the HTML content and file paths required for creating a PDF.
 * Uses compiled-assets cache (LRU with 8-hour TTL) keyed by { templateKey, versionHash }.
 * No final HTML caching - renders fresh HTML each time.
 *
 * @param params - Parameters including the template and PDF format.
 * @returns An object containing the generated HTML content, style path, header, and footer.
 * @throws An error if required template fields are missing or if rendering fails.
 */
export const renderPdfTemplate = async ({
  template,
}: CreateProcessorParams): Promise<RenderPdfResult> => {
  const pdfConfig = getConfig();

  try {
    const validatedTemplate = validateAndParseTemplate(template);

    console.log("validatedTemplate", validatedTemplate);

    // Resolve the path to the templates directory
    const fallbackTemplateFolder = path.resolve(__dirname, "..", "templates");
    let templateFolder = fallbackTemplateFolder;

    if (pdfConfig.templateFolderPath) {
      templateFolder = pdfConfig.templateFolderPath;
    } else {
      templateFolder = fallbackTemplateFolder;
    }

    // Validate template contentFileName to prevent path traversal
    validateTemplateContentFileName(validatedTemplate.contentFileName);

    // Calculate version hash from content + header + footer + CSS
    const templateKey = validatedTemplate.contentFileName;

    const filePaths = [
      "base.html",
      "components/header.html",
      "components/footer.html",
      "components/logo.html",
      "components/style.css",
      `contents/${validatedTemplate.contentFileName}.html`,
    ];

    const versionHash = await calculateVersionHash(filePaths, templateFolder);

    // Get or create compiled assets from cache
    const compiledAssets = await getOrCreateCompiledAssets(
      templateKey,
      versionHash,
      templateFolder,
      pdfConfig.cssVariables || {}
    );

    // Render dynamic variables into cached templates using schema data
    const templateVariables = {
      contentFileName: validatedTemplate.contentFileName,
      formData: validatedTemplate.contentVariables,
    };

    // Use cached logo template and render with dynamic variables
    let logoHtml: string;
    try {
      if (compiledAssets.compiledLogo) {
        // Render the cached logo template with dynamic variables
        logoHtml = nunjucks.renderString(
          compiledAssets.compiledLogo,
          templateVariables
        );
      } else {
        // Fallback to direct rendering if cached version not available
        const logoRender = await renderNunjucksTemplate(
          validateAndResolvePath("components/logo.html", templateFolder),
          templateVariables
        );
        logoHtml = logoRender.html;
      }
    } catch (err) {
      const errorMsg = `Error rendering logo component: ${err instanceof Error ? err.message : err}`;
      console.error(errorMsg);
      throw err;
    }

    // Use cached header template and render with dynamic variables
    let headerHtml: string;
    try {
      if (compiledAssets.compiledHeader) {
        // Render the cached header template with dynamic variables
        headerHtml = nunjucks.renderString(
          compiledAssets.compiledHeader,
          templateVariables
        );
      } else {
        // Fallback to direct rendering if cached version not available
        const headerRender = await renderNunjucksTemplate(
          validateAndResolvePath("components/header.html", templateFolder),
          templateVariables
        );
        headerHtml = headerRender.html;
      }
    } catch (err) {
      const errorMsg = `Error rendering header component: ${err instanceof Error ? err.message : err}`;
      console.error(errorMsg);
      throw err;
    }

    // Use cached footer template and render with dynamic variables
    let footerHtml: string;
    try {
      if (compiledAssets.compiledFooter) {
        // Render the cached footer template with dynamic variables
        footerHtml = nunjucks.renderString(
          compiledAssets.compiledFooter,
          templateVariables
        );
      } else {
        // Fallback to direct rendering if cached version not available
        const footerRender = await renderNunjucksTemplate(
          validateAndResolvePath("components/footer.html", templateFolder),
          templateVariables
        );
        footerHtml = footerRender.html;
      }
    } catch (err) {
      const errorMsg = `Error rendering footer component: ${err instanceof Error ? err.message : err}`;
      console.error(errorMsg);
      throw err;
    }

    // Create footer variations based on formData conditions
    const footerVariations = createFooterVariations(
      footerHtml,
      validatedTemplate.contentVariables,
      pdfConfig.cssVariables || {}
    );

    // Render the content template dynamically (no caching)
    let contextHtml: string;
    try {
      const templateName = getTemplateName(validatedTemplate.contentFileName);

      const contentRender = await renderNunjucksTemplate(
        validateAndResolvePath(`contents/${templateName}.html`, templateFolder),
        { ...templateVariables, ...validatedTemplate.contentVariables }
      );
      contextHtml = contentRender.html;
    } catch (err) {
      const errorMsg = `Error rendering content component: ${err instanceof Error ? err.message : err}`;
      console.error(errorMsg);
      throw new Error(`Content rendering failed: ${errorMsg}`);
    }

    // Assemble the final HTML using placeholders from compiled SSR
    const html = compiledAssets.compiledSsr
      .replace(/{{header}}/g, headerHtml)
      .replace(/{{context}}/g, contextHtml);

    // Inject CSS into html head (CSS is already processed and cached)
    const htmlWithStyle = html.replace(
      /<head>/g,
      `<head><style>${compiledAssets.combinedCss}</style>`
    );

    // Return result - NO final HTML caching as per comments
    return {
      htmlContent: htmlWithStyle,
      footer: footerVariations.fullFooter,
      headerLogo: logoHtml,
      footerWithoutFirstPageComponents:
        footerVariations.footerWithoutFirstPageComponents,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`PDF template rendering failed:`, errorMessage);
    throw new Error(`PDF template rendering failed: ${errorMessage}`);
  }
};
