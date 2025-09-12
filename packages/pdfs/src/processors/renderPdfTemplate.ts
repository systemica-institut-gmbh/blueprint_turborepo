import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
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

// Compiled-assets cache (bounded) keyed by { templateKey, versionHash }
const compiledAssetsCache: Map<
  string,
  {
    compiledSsr: string;
    compiledHeader?: string;
    compiledFooter?: string;
    combinedCss: string;
  }
> = new Map();

// Maximum cache size (bounded)
const MAX_CACHE_SIZE = 100;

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

/**
 * Calculates version hash from file content and mtimes
 * @param filePaths - Array of file paths to include in hash calculation
 * @returns SHA hash string
 */
const calculateVersionHash = async (filePaths: string[]): Promise<string> => {
  const hash = crypto.createHash("sha256");

  for (const filePath of filePaths) {
    try {
      const stats = await fs.stat(filePath);
      const content = await fs.readFile(filePath, "utf8");
      // Include both content and mtime in hash
      hash.update(content);
      hash.update(stats.mtime.getTime().toString());
    } catch (error) {
      // If file doesn't exist, include empty string
      hash.update("");
    }
  }

  return hash.digest("hex");
};

/**
 * Gets or creates compiled assets for a template key and version hash
 * @param templateKey - The template identifier
 * @param versionHash - SHA hash of content + header + footer + CSS
 * @param templateFolder - The folder containing template files
 * @param fallbackTemplateFolder - Fallback template folder
 * @returns Compiled assets object
 */
const getOrCreateCompiledAssets = async (
  templateKey: string,
  versionHash: string,
  templateFolder: string
): Promise<{
  compiledSsr: string;
  compiledHeader?: string;
  compiledFooter?: string;
  combinedCss: string;
}> => {
  const cacheKey = `${templateKey}:${versionHash}`;

  if (compiledAssetsCache.has(cacheKey)) {
    console.info(`Compiled assets already cached for ${cacheKey}`);
    return compiledAssetsCache.get(cacheKey)!;
  }

  console.info(`Compiled assets not cached for ${cacheKey}`);

  // Implement bounded cache - remove oldest entries if at limit
  if (compiledAssetsCache.size >= MAX_CACHE_SIZE) {
    const firstKey = compiledAssetsCache.keys().next().value;
    if (firstKey) {
      compiledAssetsCache.delete(firstKey);
    }
  }

  // Load and compile assets
  const baseHtml = await loadTemplateFile(
    path.join(templateFolder, "base.html"),
    "base.html"
  );

  const headerHtml = await loadTemplateFile(
    path.join(templateFolder, "components", "header.html"),
    "header.html"
  );

  const footerHtml = await loadTemplateFile(
    path.join(templateFolder, "components", "footer.html"),
    "footer.html"
  );

  const styleCss = await loadTemplateFile(
    path.join(templateFolder, "components", "style.css"),
    "style.css"
  );

  const compiledAssets = {
    compiledSsr: baseHtml,
    compiledHeader: headerHtml,
    compiledFooter: footerHtml,
    combinedCss: styleCss,
  };

  // Cache the compiled assets
  compiledAssetsCache.set(cacheKey, compiledAssets);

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
 * Uses compiled-assets cache (bounded) keyed by { templateKey, versionHash }.
 * No final HTML caching - renders fresh HTML each time.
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
  // Validate required fields for the template
  validateTemplateFields(template, ["contentFileName", "contentVariables"]);

  // Calculate version hash from content + header + footer + CSS
  const templateKey = template.contentFileName;
  const filePaths = [
    path.join(templateFolder, "base.html"),
    path.join(templateFolder, "components", "header.html"),
    path.join(templateFolder, "components", "footer.html"),
    path.join(templateFolder, "components", "style.css"),
    path.join(templateFolder, "contents", `${template.contentFileName}.html`),
  ];

  const versionHash = await calculateVersionHash(filePaths);

  // Get or create compiled assets from cache
  const compiledAssets = await getOrCreateCompiledAssets(
    templateKey,
    versionHash,
    templateFolder
  );

  // Render header with dynamic variables (no caching)
  const headerVariables = {
    formData: {
      ...(template.contentVariables ?? {}),
    },
  };

  // Render logo with dynamic variables
  let logoHtml: string;
  try {
    const logoRender = await renderNunjucksTemplate(
      path.join(templateFolder, "components", "logo.html"),
      headerVariables
    );
    logoHtml = logoRender.html;
  } catch (err) {
    const errorMsg = `Error rendering logo component: ${err instanceof Error ? err.message : err}`;
    console.error(errorMsg);
    throw err;
  }

  let headerHtml: string;
  try {
    const headerRender = await renderNunjucksTemplate(
      path.join(templateFolder, "components", "header.html"),
      headerVariables
    );
    headerHtml = headerRender.html;
  } catch (err) {
    const errorMsg = `Error rendering header component: ${err instanceof Error ? err.message : err}`;
    console.error(errorMsg);
    throw err;
  }

  // Render footer with dynamic variables (no caching)
  const footerVariables = {
    formData: {
      ...(template.contentVariables ?? {}),
    },
  };

  let footerHtml: string;
  try {
    const footerRender = await renderNunjucksTemplate(
      path.join(templateFolder, "components", "footer.html"),
      footerVariables
    );
    footerHtml = footerRender.html;
  } catch (err) {
    const errorMsg = `Error rendering footer component: ${err instanceof Error ? err.message : err}`;
    console.error(errorMsg);
    throw err;
  }

  // Create footer variations based on formData conditions
  const footerVariations = createFooterVariations(
    footerHtml,
    template.contentVariables || {}
  );

  // Render the content template dynamically (no caching)
  let contextHtml: string;
  try {
    const templateName = getTemplateName(template.contentFileName);

    const contentRender = await renderNunjucksTemplate(
      path.join(templateFolder, "contents", `${templateName}.html`),
      template.contentVariables
    );
    contextHtml = contentRender.html;
  } catch (err) {
    const errorMsg = `Error rendering content component: ${err instanceof Error ? err.message : err}`;
    console.error(errorMsg);
    throw err;
  }

  // Assemble the final HTML using placeholders from compiled SSR
  const html = compiledAssets.compiledSsr
    .replace(/{{header}}/g, headerHtml)
    .replace(/{{context}}/g, contextHtml);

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

  // Prepend cssVariablesString to the combinedCss from cache
  const combinedCss = cssVariablesString + "\n" + compiledAssets.combinedCss;

  // Inject style css into html head
  const htmlWithStyle = html.replace(
    /<head>/g,
    `<head><style>${combinedCss}</style>`
  );

  // Return result - NO final HTML caching as per comments
  return {
    htmlContent: htmlWithStyle,
    footer: footerVariations.fullFooter,
    header: logoHtml,
    footerWithoutFirstPageComponents:
      footerVariations.footerWithoutFirstPageComponents,
  };
};
