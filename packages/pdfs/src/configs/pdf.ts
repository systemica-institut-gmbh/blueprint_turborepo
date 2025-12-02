import path from "path";
import fs from "fs";
import type { PdfConfig } from "../types/pdf";

const pkgRoot = path.resolve(__dirname, "..");
const distTemplates = path.join(pkgRoot, "templates");
const srcTemplates = path.join(pkgRoot, "src", "templates");
const resolvedTemplates = fs.existsSync(distTemplates)
  ? distTemplates
  : srcTemplates;

// No default theme; apps provide per-call theme

export const configs: Record<string, PdfConfig> = {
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
};

export function getConfig(): PdfConfig {
  const config = configs.default;
  if (!config) {
    throw new Error("Default PDF configuration is missing");
  }
  return config;
}
