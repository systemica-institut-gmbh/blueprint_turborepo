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
    "--primary-color": "#ea4343",
    "--link-color": "#2B86FC",
    "--heading-color": "#3c3c3c",
    "--text-color": "#333",
    "--muted-text-color": "#6f7680",
    "--dark-text-color": "#0e0e0e",
    "--footer-text-color": "#707070",
    "--footer-name-color": "#707070",
    "--greeting-text-color": "#333",
    "--closing-name-color": "#333",
    "--warning-color": "#ea3b4a",
    "--white-color": "#FFFFFF",
    "--secondary-color": "#E2F2F2",
    "--light-background-color": "#f4f4f4",
    "--background-color": "#FFFFFF",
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
  MAX_CACHE_SIZE: 30,
  senderDetails: {} as Partial<senderConfig>,
  transporterOptions: {} as Partial<createTransporter>,
  emailHost: "" as string,
} as const;

const emailConfigManager = createConfigManager(DEFAULT_CONFIG);

export const defaultConfig = DEFAULT_CONFIG; 

export const getConfig = () => emailConfigManager.getConfig();

export const updateConfig = (updates: Partial<typeof DEFAULT_CONFIG>) =>
  emailConfigManager.updateConfig(updates);