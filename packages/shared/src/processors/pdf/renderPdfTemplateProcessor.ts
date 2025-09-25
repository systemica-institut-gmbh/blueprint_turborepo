import fs from "fs/promises";
import path from "path";
import { compile } from "svelte/compiler";
import { buildSync } from "esbuild";
import type {
  RenderPdfProcessorParams,
  RenderPdfResult,
  TemplateCache,
  TemplateParams,
} from "../../interfaces/pdf";
import { getConfig } from "../../config/pdf";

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
  requiredFields: string[],
): void => {
  requiredFields.forEach((field) => {
    if (formData[field] === undefined) {
      throw new Error(`formData.${field} is required.`); // Throw error if field is missing
    }
  });
};

export const renderSvelteComponent = async (
  filePath: string,
  variables: object = {},
): Promise<{ html: string }> => {
  // Read the content of the Svelte component file
  const content = await fs.readFile(filePath, "utf8");

  // Compile the Svelte component for server-side rendering
  const { js } = compile(content, { generate: "server" });

  // Bundle the compiled JavaScript code using esbuild
  const bundleResult = buildSync({
    stdin: {
      contents: js.code,
      resolveDir: path.dirname(filePath),
      loader: "js",
    },
    platform: "node",
    format: "cjs",
    bundle: true,
    write: false,
    alias: {
      "svelte/internal": require.resolve("svelte/internal"),
      svelte: require.resolve("svelte"),
    },
  });

  // Execute the bundled code in a new module context
  const module: any = { exports: {} };
  const requireFunc = () => {
    // Check if bundleResult has outputFiles and at least one file
    if (!bundleResult.outputFiles || bundleResult.outputFiles.length === 0) {
      throw new Error("Bundle result does not contain any output files");
    }

    const outputFile = bundleResult.outputFiles[0];
    if (!outputFile || !outputFile.text) {
      throw new Error("Bundle output file is missing or has no text content");
    }

    const fn = new Function("module", "exports", outputFile.text);
    fn(module, module.exports);
    return { render: module.exports.default.render };
  };

  const { html } = requireFunc().render(variables);
  return { html };
};

async function loadTemplateFile(
  filePath: string,
  label: string,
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
  variables: Omit<TemplateParams, "contentFileName">,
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
        "base.html",
      ),
      "base.html",
    );
    templateCache.logoHtml = await loadTemplateFile(
      path.join(
        isLogoTemplateExists ? templateFolder : fallbackTemplateFolder,
        "components",
        "logo.html",
      ),
      "logo.html",
    );

    const pdfConfig = getConfig();
    // Load footer template and precompile it with default footer variables
    templateCache.footerTemplate = await loadTemplateFile(
      path.join(
        isFooterTemplateExists ? templateFolder : fallbackTemplateFolder,
        "components",
        "footer.html",
      ),
      "footer.html",
    );
    const defaultFooterVariables = {
      formData: {
        ...(pdfConfig.footerVariables?.formData ?? {}),
        ...(variables.footerVariables?.formData ?? {}),
      },
    };

    const footerRenderResult = await renderSvelteComponent(
      path.join(
        isFooterTemplateExists ? templateFolder : fallbackTemplateFolder,
        "components",
        "footer.html",
      ),
      defaultFooterVariables,
    );
    templateCache.compiledFooterHtml = footerRenderResult.html;

    // Load style CSS
    templateCache.styleCss = await loadTemplateFile(
      path.join(
        isStyleCssExists ? templateFolder : fallbackTemplateFolder,
        "components",
        "style.css",
      ),
      "style.css",
    );

    console.info("Template cache prewarming complete.");
  } catch (error) {
    console.error(error);
    throw error;
  }
};

/**
 * Generates the HTML content and file paths required for creating a PDF.
 * Uses cached final output when available.
 *
 * @param params - Parameters including the template and PDF format.
 * @returns An object containing the generated HTML content, style path, header, and footer.
 * @throws An error if required template fields are missing or if rendering fails.
 */
export const renderPdfTemplateProcessor = async ({
  template,
  pdfFormat,
}: RenderPdfProcessorParams): Promise<RenderPdfResult> => {
  const pdfConfig = getConfig();

  // Resolve the path to the templates directory
  const fallbackTemplateFolder = path.resolve(
    __dirname,
    "..",
    "..",
    "templates",
    "pdf",
  );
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
      path.join(
        templateFolder,
        "contents",
        `${template?.contentFileName}.html`,
      ),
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
      "Static template cache is missing. Attempting to prewarm cache...",
    );
    await prewarmTemplateCache(
      fallbackTemplateFolder,
      templateFolder,
      true,
      isBaseTemplateExists,
      isLogoTemplateExists,
      isFooterTemplateExists,
      isStyleCssExists,
      template,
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
      ...(pdfConfig.headerVariables?.formData ?? {}),
      ...(template.headerVariables?.formData ?? {}),
    },
  };

  // For the header, if no dynamic variables are provided, use the cached precompiled version.
  let headerHtml: string;
  try {
    const headerRender = await renderSvelteComponent(
      path.join(
        isHeaderTemplateExists ? templateFolder : fallbackTemplateFolder,
        "components",
        "header.html",
      ),
      headerVariables,
    );
    headerHtml = headerRender.html;
  } catch (err) {
    const errorMsg = `Error rendering header component: ${err instanceof Error ? err.message : err}`;
    console.error(errorMsg);
    throw err;
  }

  const footerHtml = templateCache.compiledFooterHtml;

  // Render the content template dynamically (no caching here).
  let contextHtml: string;
  try {
    const contentRender = await renderSvelteComponent(
      path.join(
        isContentTemplateExists ? templateFolder : fallbackTemplateFolder,
        "contents",
        `${template.contentFileName}.html`,
      ),
      template.contentVariables,
    );
    contextHtml = contentRender.html;
  } catch (err) {
    const errorMsg = `Error rendering content component: ${err instanceof Error ? err.message : err}`;
    console.error(errorMsg);
    throw err;
  }

  // Assemble the final HTML using Svelte placeholders.
  const html = templateCache.baseHtml
    .replace(/{{logo}}/g, templateCache.logoHtml)
    .replace(/{{header}}/g, headerHtml)
    .replace(/{{context}}/g, contextHtml);

  const styleCss = await fs.readFile(
    path.join(
      isStyleCssExists ? templateFolder : fallbackTemplateFolder,
      "components",
      "style.css",
    ),
    "utf8",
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
    `<head><style>${combinedCss}</style>`,
  );

  const result: RenderPdfResult = {
    htmlContent: htmlWithStyle,
    footer: footerHtml,
    header: headerHtml,
  };

  // Cache the final output for future calls.
  finalOutputCache.set(cacheKey, result);

  return result;
};
