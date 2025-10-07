import path from "path";
import fs from "fs";
import { createConfigManager } from "@repo/utils";
import { type senderConfig, type createTransporter } from "../schemas/email";

const pkgRoot = path.resolve(__dirname, "..");
const distTemplates = path.join(pkgRoot, "templates");
const srcTemplates = path.join(pkgRoot, "src", "templates");
const resolvedTemplates = fs.existsSync(distTemplates)
  ? distTemplates
  : srcTemplates;

// Default configuration
const DEFAULT_CONFIG = {
  templateFolderPath: resolvedTemplates,
  cssVariables: {
    // colors
    "--primary-color": "#ea4343",
    "--white-color": "#FFFFFF",
    "--light-background-color": "#f4f4f4",
    "--text-color-primary": "#0E0E0E",
    "--text-color-secondary": "#707070",

    // font family
    "--font-family": "Arial, sans-serif",

    // font sizes
    "--font-size-12": "12px",
    "--font-size-14": "14px",
    "--font-size-16": "16px",
    "--font-size-18": "18px",

    // font weights
    "--font-weight-500": "500",
    "--font-weight-600": "600",
    "--font-weight-700": "700",

    // Archive only being used in archived templates
    "--text-color": "#333",
    "--link-color": "#2B86FC",
    "--heading-color": "#3c3c3c",
    "--warning-color": "#ea3b4a",
    "--warning-background": "#fff3cd",
    "--warning-accent": "#ffc107",
    "--info-background": "#f8f9fa",
    "--info-accent": "#007bff",
    "--danger-background": "#f8d7da",
    "--danger-accent": "#dc3545",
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