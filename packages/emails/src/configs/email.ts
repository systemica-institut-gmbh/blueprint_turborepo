import path from "path";
import fs from "fs";
import { createConfigManager } from "@repo/utils";
import { defaultTheme, getLegacyCSSVariables } from "@repo/design-system";
import { type senderConfig, type createTransporter } from "../schemas/email";

const pkgRoot = path.resolve(__dirname, "..");
const distTemplates = path.join(pkgRoot, "templates");
const srcTemplates = path.join(pkgRoot, "src", "templates");
const resolvedTemplates = fs.existsSync(distTemplates)
  ? distTemplates
  : srcTemplates;

// Generate CSS variables from design system theme
const designSystemCssVariables = getLegacyCSSVariables(defaultTheme);

// Default configuration
const DEFAULT_CONFIG = {
  templateFolderPath: resolvedTemplates,
  // Use CSS variables from design system instead of hardcoded values
  cssVariables: {
    ...designSystemCssVariables,
    // Email-specific overrides if needed
    // You can still override specific variables here
  },
  MAX_TOTAL_ATTACHMENTS_BYTES: 20 * 1024 * 1024, // 20 MB
  MAX_TOTAL_RECIPIENTS: 100, // cap across to + cc + bcc
  MAX_TEMPLATE_SIZE: 1024 * 1024, // 1 MB
  EMAIL_TEMPLATE_CACHE_MAX_SIZE: 100,
  EMAIL_TEMPLATE_CACHE_TTL: 8 * 60 * 60 * 1000, // 8 hours
  senderDetails: {} as Partial<senderConfig>,
  transporterOptions: {} as Partial<createTransporter>,
  emailHost: "" as string,
} as const;

const emailConfigManager = createConfigManager(DEFAULT_CONFIG);

export const defaultConfig = DEFAULT_CONFIG;

export const getConfig = () => emailConfigManager.getConfig();

export const updateConfig = (updates: Partial<typeof DEFAULT_CONFIG>) =>
  emailConfigManager.updateConfig(updates);

/**
 * Get CSS variables for a specific theme
 * @param themeName - The theme to use ('default' or 'dark')
 * @returns CSS variables object
 */
export function getThemeCssVariables(
  themeName: "default" | "dark" = "default",
): Record<string, string> {
  const { darkTheme } = require("@repo/design-system");
  const theme = themeName === "dark" ? darkTheme : defaultTheme;
  return getLegacyCSSVariables(theme);
}