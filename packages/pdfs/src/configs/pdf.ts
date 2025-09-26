import path from "path";
import fs from "fs";

const pkgRoot = path.resolve(__dirname, "..");
const distTemplates = path.join(pkgRoot, "templates");
const srcTemplates = path.join(pkgRoot, "src", "templates");
const resolvedTemplates = fs.existsSync(distTemplates)
  ? distTemplates
  : srcTemplates;

export const configs: Record<string, any> = {
  default: {
    templateFolderPath: resolvedTemplates,
    cssVariables: {
      "--font-family": "Inter",
      // font sizes
      "--font-size-10": "10px",
      "--font-size-12": "12px",
      "--font-size-14": "14px",
      "--font-size-16": "16px",
      "--font-size-18": "18px",
      "--font-size-20": "20px",
      "--font-size-24": "24px",

      // font weights
      "--font-weight-500": "500",
      "--font-weight-600": "600",
      "--font-weight-700": "700",

      // colors
      "--text-primary": "#707070",
      "--color-white": "#FFFFFF",
      "--color-primary": "#ea4343",
      "--color-dark-gray": "#0E0E0E",
      "--color-smoky": "#F3F3F3",
      "--color-gray": "#3C3C3C",
    },
    MAX_BROWSER_AGE_MS: 60 * 60 * 1000, // 1 hour
    MAX_BROWSER_USAGE: 1000, // e.g., recycle after 1000 PDFs
    MAX_PAGE_POOL_SIZE: 100, // Maximum number of pages to keep in pool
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
  // add config to configs
  configs[configKey] = {};
}

export function updateConfig(
  configKey: string,
  config: Record<string, any>,
): void {
  // update config in configs
  configs[configKey] = config;
}
