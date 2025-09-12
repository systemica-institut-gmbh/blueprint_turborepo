import fs from "fs/promises";
import path from "path";
import type {
  RenderPdfProcessorParams,
  RenderPdfResult,
  TemplateCache,
  TemplateParams,
} from "../interfaces";
import { getConfig } from "../configs";
import nunjucks from "nunjucks";
import {
  formatDate,
  addDays,
  calculateInvoiceTotal,
  getTemplateName,
} from "../utils";

const templateFolder = path.resolve(__dirname, "..", "templates");

const env = nunjucks.configure(templateFolder, {
  autoescape: true,
});

// Add custom filters
env.addFilter("formatDate", formatDate);
env.addFilter("addDays", addDays);
env.addFilter("calculateInvoiceTotal", calculateInvoiceTotal);

// Cache for static templates (populated at startup or on forced refresh)
const templateCache: Partial<TemplateCache> = {};

// Cache for final output HTML per unique request
const finalOutputCache: Map<string, RenderPdfResult> = new Map();

/**
 * Validates that all required fields in formData are present.
 *
 * @param {object} formData - The form data to validate.
 * @param {string[]} requiredFields - The list of required fields.
 * @throws {Error} Throws an error if a required field is missing.
 */
export const validateTemplateFields = (
  formData: any,
  requiredFields: string[]
): void => {
  requiredFields.forEach((field) => {
    if (formData[field] === undefined) {
      throw new Error(`formData.${field} is required.`); // Throw error if field is missing
    }
  });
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

export const clearRenderPdfTemplateCache = (): void => {
  finalOutputCache.clear();
  // Also clear templateCache if needed
  Object.keys(templateCache).forEach(key => {
    delete templateCache[key as keyof TemplateCache];
  });
};

/**
 * Prewarms (or refreshes) the static template cache.
 * This should be called once during application startup or when a forced refresh is needed.
 *
 * @param templateFolder - The folder containing all template files.
 * @param forceRefresh - If true, forces a cache refresh.
 */
export const prewarmTemplateCache = async (
  fallbackTemplateFolder: string,
  templateFolder: string,
  forceRefresh: boolean = false,
  isBaseTemplateExists: boolean,
  isLogoTemplateExists: boolean,
  isFooterTemplateExists: boolean,
  isStyleCssExists: boolean,
  variables: Omit<TemplateParams, "contentFileName">
): Promise<void> => {
  if (!forceRefresh && templateCache.baseHtml) {
    console.info("Template cache already prewarmed; skipping refresh.");
    return;
  }

  console.info(`Prewarming template cache from folder: ${templateFolder}`);
  try {
    // Load base HTML and logo
    templateCache.baseHtml = await loadTemplateFile(
      path.join(
        isBaseTemplateExists ? templateFolder : fallbackTemplateFolder,
        "base.html"
      ),
      "base.html"
    );
    templateCache.logoHtml = await loadTemplateFile(
      path.join(
        isLogoTemplateExists ? templateFolder : fallbackTemplateFolder,
        "components",
        "logo.html"
      ),
      "logo.html"
    );
    const defaultLogoVariables = {
      formData: {
        ...(variables?.contentVariables ?? {}),
      },
    };
    const logoRenderResult = await renderNunjucksTemplate(
      path.join(
        isLogoTemplateExists ? templateFolder : fallbackTemplateFolder,
        "components",
        "logo.html"
      ),
      defaultLogoVariables
    );
    templateCache.logoHtml = logoRenderResult.html;

    // Load footer template and precompile it with default footer variables
    templateCache.footerTemplate = await loadTemplateFile(
      path.join(
        isFooterTemplateExists ? templateFolder : fallbackTemplateFolder,
        "components",
        "footer.html"
      ),
      "footer.html"
    );
    const defaultFooterVariables = {
      formData: {
        ...(variables.contentVariables ?? {}),
      },
    };

    const footerRenderResult = await renderNunjucksTemplate(
      path.join(
        isFooterTemplateExists ? templateFolder : fallbackTemplateFolder,
        "components",
        "footer.html"
      ),
      defaultFooterVariables
    );
    templateCache.compiledFooterHtml = footerRenderResult.html;

    // Load style CSS
    templateCache.styleCss = await loadTemplateFile(
      path.join(
        isStyleCssExists ? templateFolder : fallbackTemplateFolder,
        "components",
        "style.css"
      ),
      "style.css"
    );

    console.info("Template cache prewarming complete.");
  } catch (error) {
    console.error(error);
    throw error;
  }
};

/**
 * Creates footer variations based on formData conditions
 * @param footerTemplate - The original footer template
 * @param formData - The form data containing conditions
 * @returns Object with full footer and footer without first-page-only components
 */
const createFooterVariations = (
  footerTemplate: string,
  formData: any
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

  return {
    fullFooter,
    footerWithoutFirstPageComponents,
  };
};

/**
 * Generates the HTML content and file paths required for creating a PDF.
 * Uses cached final output when available.
 *
 * @param params - Parameters including the template and PDF format.
 * @returns An object containing the generated HTML content, style path, header, and footer.
 * @throws An error if required template fields are missing or if rendering fails.
 */
export const renderPdfTemplate = async ({
  template,
  pdfFormat,
}: RenderPdfProcessorParams): Promise<RenderPdfResult> => {
  const pdfConfig = getConfig();

  // Resolve the path to the templates directory
  const fallbackTemplateFolder = path.resolve(__dirname, "..", "templates");
  let templateFolder = fallbackTemplateFolder;

  if (pdfConfig.templateFolderPath) {
    templateFolder = pdfConfig.templateFolderPath;
  } else {
    templateFolder = fallbackTemplateFolder;
  }

  // Check if the primary templateFolder exists, otherwise use fallback
  let isBaseTemplateExists = false;
  let isHeaderTemplateExists = false;
  let isFooterTemplateExists = false;
  let isLogoTemplateExists = false;
  let isContentTemplateExists = false;
  let isStyleCssExists = false;

  try {
    await fs.access(path.join(templateFolder, "base.html"));
    isBaseTemplateExists = true;
  } catch (error) {
    isBaseTemplateExists = false;
  }

  try {
    await fs.access(path.join(templateFolder, "components", "header.html"));
    isHeaderTemplateExists = true;
  } catch (error) {
    isHeaderTemplateExists = false;
  }

  try {
    await fs.access(path.join(templateFolder, "components", "footer.html"));
    isFooterTemplateExists = true;
  } catch (error) {
    isFooterTemplateExists = false;
  }

  try {
    await fs.access(path.join(templateFolder, "components", "logo.html"));
    isLogoTemplateExists = true;
  } catch (error) {
    isLogoTemplateExists = false;
  }

  try {
    await fs.access(
      path.join(templateFolder, "contents", `${template?.contentFileName}.html`)
    );
    isContentTemplateExists = true;
  } catch (error) {
    isContentTemplateExists = false;
  }

  try {
    await fs.access(path.join(templateFolder, "components", "style.css"));
    isStyleCssExists = true;
  } catch (error) {
    isStyleCssExists = false;
  }

  // Validate required fields for the template
  validateTemplateFields(template, ["contentFileName", "contentVariables"]);

  // Use a cache key based on the provided parameters.
  const cacheKey = JSON.stringify({ template, pdfFormat });
  if (finalOutputCache.has(cacheKey)) {
    console.info("Returning cached final output HTML.");
    return finalOutputCache.get(cacheKey)!;
  }

  // Check that the static cache is available; if not, attempt to refresh it.
  if (
    !templateCache.baseHtml ||
    !templateCache.logoHtml ||
    !templateCache.footerTemplate ||
    !templateCache.compiledFooterHtml ||
    !templateCache.styleCss
  ) {
    console.warn(
      "Static template cache is missing. Attempting to prewarm cache..."
    );
    await prewarmTemplateCache(
      fallbackTemplateFolder,
      templateFolder,
      true,
      isBaseTemplateExists,
      isLogoTemplateExists,
      isFooterTemplateExists,
      isStyleCssExists,
      template
    );
    if (
      !templateCache.baseHtml ||
      !templateCache.logoHtml ||
      !templateCache.footerTemplate ||
      !templateCache.compiledFooterHtml ||
      !templateCache.styleCss
    ) {
      const errorMsg =
        "Template cache is not available even after forced prewarm.";
      console.error(errorMsg);
      throw new Error(errorMsg);
    }
  }

  // Merge header variables with defaults.
  const headerVariables = {
    formData: {
      ...(template.contentVariables ?? {}),
    },
  };

  // For the header, if no dynamic variables are provided, use the cached precompiled version.
  let headerHtml: string;
  try {
    const headerRender = await renderNunjucksTemplate(
      path.join(
        isHeaderTemplateExists ? templateFolder : fallbackTemplateFolder,
        "components",
        "header.html"
      ),
      headerVariables
    );
    headerHtml = headerRender.html;
  } catch (err) {
    const errorMsg = `Error rendering header component: ${err instanceof Error ? err.message : err}`;
    console.error(errorMsg);
    throw err;
  }

  // Create footer variations based on formData conditions
  const footerVariations = createFooterVariations(
    templateCache.compiledFooterHtml,
    template.contentVariables || {}
  );

  // Render the content template dynamically (no caching here).
  let contextHtml: string;
  try {
    const templateName = getTemplateName(template.contentFileName);

    const contentRender = await renderNunjucksTemplate(
      path.join(
        isContentTemplateExists ? templateFolder : fallbackTemplateFolder,
        "contents",
        `${templateName}.html`
      ),
      template.contentVariables
    );
    contextHtml = contentRender.html;
  } catch (err) {
    const errorMsg = `Error rendering content component: ${err instanceof Error ? err.message : err}`;
    console.error(errorMsg);
    throw err;
  }

  // Assemble the final HTML using placeholders.
  const html = templateCache.baseHtml
    .replace(/{{header}}/g, headerHtml)
    .replace(/{{context}}/g, contextHtml);

  const styleCss = await fs.readFile(
    path.join(
      isStyleCssExists ? templateFolder : fallbackTemplateFolder,
      "components",
      "style.css"
    ),
    "utf8"
  );

  // Convert cssVariables to :root CSS custom properties
  function cssVariablesToString(cssVariables: Record<string, string>): string {
    return `:root {\n${Object.entries(cssVariables)
      .map(([key, value]) => `  ${key}: ${value};`)
      .join("\n")}\n}`;
  }

  let cssVariablesString = "";
  if (pdfConfig.cssVariables && typeof pdfConfig.cssVariables === "object") {
    cssVariablesString = cssVariablesToString(pdfConfig.cssVariables);
  }

  // Prepend cssVariablesString to the styleCss
  const combinedCss = cssVariablesString + "\n" + styleCss;

  // inject style css into html head
  const htmlWithStyle = html.replace(
    /<head>/g,
    `<head><style>${combinedCss}</style>`
  );

  const result: RenderPdfResult = {
    htmlContent: htmlWithStyle,
    footer: footerVariations.fullFooter,
    header: templateCache.logoHtml,
    footerWithoutFirstPageComponents:
      footerVariations.footerWithoutFirstPageComponents,
  };

  // Cache the final output for future calls.
  finalOutputCache.set(cacheKey, result);

  return result;
};
