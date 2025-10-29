import path from "path";
import fs from "fs";
import { getCSSVariables, type Theme } from "@repo/design-system";

const pkgRoot = path.resolve(__dirname, "..");
const distTemplates = path.join(pkgRoot, "templates");
const srcTemplates = path.join(pkgRoot, "src", "templates");
const resolvedTemplates = fs.existsSync(distTemplates)
  ? distTemplates
  : srcTemplates;

// No default theme; apps provide per-call theme

export const configs: Record<string, any> = {
  default: {
    templateFolderPath: resolvedTemplates,
    // CSS variables (empty by default; provided per call)
    cssVariables: {},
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
export function getCssVariables(theme: Theme): Record<string, string> {
  return getCSSVariables(theme);
}
