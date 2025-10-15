import path from "path";
import fs from "fs";
import { defaultTheme, getLegacyCSSVariables } from "@repo/design-system";

const pkgRoot = path.resolve(__dirname, "..");
const distTemplates = path.join(pkgRoot, "templates");
const srcTemplates = path.join(pkgRoot, "src", "templates");
const resolvedTemplates = fs.existsSync(distTemplates)
  ? distTemplates
  : srcTemplates;

// Generate CSS variables from design system theme
const designSystemCssVariables = getLegacyCSSVariables(defaultTheme);

export const configs: Record<string, any> = {
  default: {
    templateFolderPath: resolvedTemplates,
    // Use CSS variables from design system
    cssVariables: {
      ...designSystemCssVariables,
      // You can still override specific variables if needed
      // "--custom-variable": "custom-value",
    },
    MAX_BROWSER_AGE_MS: 60 * 60 * 1000, // 1 hour
    MAX_BROWSER_USAGE: 1000,
    MAX_PAGE_POOL_SIZE: 100,
    FORMAT: "A4",
    ORIENTATION: {
      PORTRAIT: "portrait",
      LANDSCAPE: "landscape",
    },
    PDF_OPTIONS: {
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: true,
    },
    BROWSER: {
      HEADLESS: true,
    },
    TIMEZONE: "Europe/Zurich",
    CACHE: {
      MAX_SIZE: 100,
      TTL_MS: 8 * 60 * 60 * 1000, // 8 hours
    },
  },
  incidentManagement: {},
};

let currentConfig = configs.default;

export function setConfig(configKey: keyof typeof configs): void {
  if (configs[configKey]) {
    currentConfig = configs[configKey];
  } else {
    throw new Error(`Config "${configKey}" not found`);
  }
}

export function getConfig() {
  return currentConfig;
}

export function addConfig(configKey: string): void {
  configs[configKey] = {};
}

export function updateConfig(
  configKey: string,
  config: Record<string, any>,
): void {
  configs[configKey] = { ...configs[configKey], ...config };
}

/**
 * Get CSS variables for a specific theme
 * @param themeName - The theme to use ('default' or 'dark')
 * @returns CSS variables object
 */
export function getThemeCssVariables(themeName: 'default' | 'dark' = 'default'): Record<string, string> {
  const theme = themeName === 'dark' 
    ? require("@repo/design-system").darkTheme 
    : defaultTheme;
  return getLegacyCSSVariables(theme);
}