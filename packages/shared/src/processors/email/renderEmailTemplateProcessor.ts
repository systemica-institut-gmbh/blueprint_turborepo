import fs from "fs/promises";
import path from "path";
import { getConfig } from "../../../../configs/src/email";
import { type SmtpTemplate } from "../../interfaces/email/smtpInterface";

// Module‑level cache for static email template files
const staticEmailCache: Map<string, string> = new Map();

/**
 * Replaces placeholders in a string with the corresponding values from a data object.
 * @param {string} content - The content string with placeholders.
 * @param {{ [key: string]: string }} data - The data object with values to replace placeholders.
 * @returns {string} - The content string with placeholders replaced by corresponding values.
 */
const replacePlaceholders = (
  content: string,
  data: Record<string, any>,
): string => {
  // Iterate through data object and replace placeholders in content string
  for (const key in data) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      // Replace each placeholder in the content with its corresponding value
      content = content.replace(new RegExp(`{{${key}}}`, "g"), data[key]);
    }
  }
  return content;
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
    console.error(`Error reading email template file ${filePath}: ${error}`);
    throw error;
  }
}

/**
 * Prewarms the email template cache by loading key static assets.
 */
export async function prewarmEmailTemplates(
  fallbackTemplateFolder: string,
  templateFolder: string,
  isBaseTemplateExists: boolean,
  isHeaderTemplateExists: boolean,
  isFooterTemplateExists: boolean,
  isGreetingTemplateExists: boolean,
  isClosingTemplateExists: boolean,
): Promise<void> {
  const files = [
    path.join(
      isBaseTemplateExists ? templateFolder : fallbackTemplateFolder,
      "base.html",
    ),
    path.join(
      isHeaderTemplateExists ? templateFolder : fallbackTemplateFolder,
      "components",
      "header.html",
    ),
    path.join(
      isGreetingTemplateExists ? templateFolder : fallbackTemplateFolder,
      "components",
      "greeting.html",
    ),
    path.join(
      isClosingTemplateExists ? templateFolder : fallbackTemplateFolder,
      "components",
      "closing.html",
    ),
    path.join(
      isFooterTemplateExists ? templateFolder : fallbackTemplateFolder,
      "components",
      "footer.html",
    ),
  ];
  await Promise.all(files.map((file) => getStaticEmailFile(file)));
}

/**
 * Attempts to get a template file with fallback:
 * if loading from cache fails, reinitialize prewarming and retry.
 */
async function getTemplateFileWithFallback(
  filePath: string,
  fallbackTemplateFolder: string,
  templateFolder: string,
  isBaseTemplateExists: boolean,
  isHeaderTemplateExists: boolean,
  isFooterTemplateExists: boolean,
  isGreetingTemplateExists: boolean,
  isClosingTemplateExists: boolean,
): Promise<string> {
  try {
    return await getStaticEmailFile(filePath);
  } catch (error) {
    console.warn(
      `Failed to load ${filePath} from cache. Rewarming cache and retrying.`,
    );
    await prewarmEmailTemplates(
      fallbackTemplateFolder,
      templateFolder,
      isBaseTemplateExists,
      isHeaderTemplateExists,
      isFooterTemplateExists,
      isGreetingTemplateExists,
      isClosingTemplateExists,
    );
    return await getStaticEmailFile(filePath);
  }
}

/**
 * Generates an email message using the provided SmtpTemplate.
 * Precompiles and renders template parts with Eta and assembles the final HTML.
 *
 * @param {SmtpTemplate} template - The template parameters for generating the email.
 * @returns {Promise<string>} - The generated email HTML content.
 */
export const renderEmailTemplateProcessor = async (
  template: SmtpTemplate,
): Promise<string> => {
  try {
    const emailConfig = getConfig();

    // Resolve the path to the templates directory
    const fallbackTemplateFolder = path.resolve(
      __dirname,
      "..",
      "..",
      "templates",
      "email",
    );
    let templateFolder = fallbackTemplateFolder;

    if (emailConfig.templateFolderPath) {
      templateFolder = emailConfig.templateFolderPath;
    } else {
      templateFolder = fallbackTemplateFolder;
    }

    let isBaseTemplateExists = false;
    let isHeaderTemplateExists = false;
    let isFooterTemplateExists = false;
    let isGreetingTemplateExists = false;
    let isClosingTemplateExists = false;
    let isContentTemplateExists = false;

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
      await fs.access(path.join(templateFolder, "components", "greeting.html"));
      isGreetingTemplateExists = true;
    } catch (error) {
      isGreetingTemplateExists = false;
    }

    try {
      await fs.access(path.join(templateFolder, "components", "closing.html"));
      isClosingTemplateExists = true;
    } catch (error) {
      isClosingTemplateExists = false;
    }

    try {
      await fs.access(
        path.join(
          templateFolder,
          "contents",
          `${template.contentFileName}.html`,
        ),
      );
      isContentTemplateExists = true;
    } catch (error) {
      isContentTemplateExists = false;
    }

    // Prewarm cache for common static templates
    await prewarmEmailTemplates(
      fallbackTemplateFolder,
      templateFolder,
      isBaseTemplateExists,
      isHeaderTemplateExists,
      isFooterTemplateExists,
      isGreetingTemplateExists,
      isClosingTemplateExists,
    );

    // Load template parts using fallback wrapper
    const [
      baseTemplate,
      headerTemplate,
      greetingTemplate,
      closingTemplate,
      footerTemplate,
      contentTemplate,
    ] = await Promise.all([
      getTemplateFileWithFallback(
        path.join(
          isBaseTemplateExists ? templateFolder : fallbackTemplateFolder,
          "base.html",
        ),
        fallbackTemplateFolder,
        templateFolder,
        isBaseTemplateExists,
        isHeaderTemplateExists,
        isFooterTemplateExists,
        isGreetingTemplateExists,
        isClosingTemplateExists,
      ),
      getTemplateFileWithFallback(
        path.join(
          isHeaderTemplateExists ? templateFolder : fallbackTemplateFolder,
          "components",
          "header.html",
        ),
        fallbackTemplateFolder,
        templateFolder,
        isBaseTemplateExists,
        isHeaderTemplateExists,
        isFooterTemplateExists,
        isGreetingTemplateExists,
        isClosingTemplateExists,
      ),
      getTemplateFileWithFallback(
        path.join(
          isGreetingTemplateExists ? templateFolder : fallbackTemplateFolder,
          "components",
          "greeting.html",
        ),
        fallbackTemplateFolder,
        templateFolder,
        isBaseTemplateExists,
        isHeaderTemplateExists,
        isFooterTemplateExists,
        isGreetingTemplateExists,
        isClosingTemplateExists,
      ),
      getTemplateFileWithFallback(
        path.join(
          isClosingTemplateExists ? templateFolder : fallbackTemplateFolder,
          "components",
          "closing.html",
        ),
        fallbackTemplateFolder,
        templateFolder,
        isBaseTemplateExists,
        isHeaderTemplateExists,
        isFooterTemplateExists,
        isGreetingTemplateExists,
        isClosingTemplateExists,
      ),
      getTemplateFileWithFallback(
        path.join(
          isFooterTemplateExists ? templateFolder : fallbackTemplateFolder,
          "components",
          "footer.html",
        ),
        fallbackTemplateFolder,
        templateFolder,
        isBaseTemplateExists,
        isHeaderTemplateExists,
        isFooterTemplateExists,
        isGreetingTemplateExists,
        isClosingTemplateExists,
      ),
      getTemplateFileWithFallback(
        path.join(
          isContentTemplateExists ? templateFolder : fallbackTemplateFolder,
          "contents",
          `${template.contentFileName}.html`,
        ),
        fallbackTemplateFolder,
        templateFolder,
        isBaseTemplateExists,
        isHeaderTemplateExists,
        isFooterTemplateExists,
        isGreetingTemplateExists,
        isClosingTemplateExists,
      ),
    ]);

    // Replace placeholders in each template section with corresponding data
    const headerContent = replacePlaceholders(headerTemplate, {
      ...emailConfig?.headerData,
    });
    const baseContent = replacePlaceholders(baseTemplate, {
      ...template?.baseData,
    });
    const greetingContent = replacePlaceholders(greetingTemplate, {
      ...template?.greetingsData,
    });
    const mainContent = replacePlaceholders(contentTemplate, {
      ...template?.contentData,
    });
    const closingContent = replacePlaceholders(closingTemplate, {
      ...emailConfig?.closingData,
    });
    const footerContent = replacePlaceholders(footerTemplate, {
      ...emailConfig?.footerData,
    });

    // Assemble final email content by merging all sections
    let finalContent = baseContent
      .replace("{{> logo}}", headerContent) // Insert header content where logo placeholder is
      .replace("{{{greeting}}}", greetingContent) // Insert greeting content
      .replace("{{{content}}}", mainContent) // Insert main content
      .replace("{{{closing}}}", closingContent) // Insert closing content
      .replace("{{> footer}}", footerContent); // Insert footer content

    const cssVariables = emailConfig?.cssVariables || {};
    // Replace CSS variables with actual values for Gmail compatibility (do this once on final content)
    Object.entries(cssVariables).forEach(([key, value]) => {
      if (key.startsWith("--")) {
        const variableRegex = new RegExp(
          `var\\(${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`,
          "g",
        );
        finalContent = finalContent.replace(variableRegex, value as string);
      }
    });

    return finalContent;
  } catch (error) {
    throw new Error(`Failed to generate email message: ${error}`);
  }
};
