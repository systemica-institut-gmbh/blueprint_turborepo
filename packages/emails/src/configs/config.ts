// import path from "path";
import type { brandingData } from "../interfaces/branding";
import type { emailTemplateConfig } from "../types/config";
import path from "path";
import type { configNode, configRegistry, customBrandingData } from "../types/config";

// Define more specific types for configuration


// Legacy configuration system (maintained for backward compatibility)
export const configs: configRegistry = {
  default: {
    // Global debug switch for the emails package
    // Set via env SMTP_DEBUG=true|1|yes to enable verbose logs
    debug: false,
    
    // Retry configuration with jitter for transient failures
    retryConfig: {
      maxAttempts: process.env.EMAIL_MAX_RETRY_ATTEMPTS ? parseInt(process.env.EMAIL_MAX_RETRY_ATTEMPTS, 10) : 3,
      baseDelayMs: process.env.EMAIL_RETRY_BASE_DELAY_MS ? parseInt(process.env.EMAIL_RETRY_BASE_DELAY_MS, 10) : 15000,
      maxDelayMs: process.env.EMAIL_RETRY_MAX_DELAY_MS ? parseInt(process.env.EMAIL_RETRY_MAX_DELAY_MS, 10) : 60000,
      jitterFactor: process.env.EMAIL_RETRY_JITTER_FACTOR ? parseFloat(process.env.EMAIL_RETRY_JITTER_FACTOR) : 0.5
    },
    templateFolderPath: path.resolve(__dirname, "..", "templates"),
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
      // Semantic alert/info/danger variables for templates
      "--warning-background": "#fff3cd",
      "--warning-accent": "#ffc107",
      "--info-background": "#f8f9fa",
      "--info-accent": "#007bff",
      "--danger-background": "#f8d7da",
      "--danger-accent": "#dc3545"
    },
    headerData: {
      logoSrc: process.env.EMAIL_LOGO_SRC ,
      logoHref: process.env.EMAIL_LOGO_HREF ,
      logoAlt: process.env.EMAIL_LOGO_ALT 
    },
    footerData: {
      senderFooterName: process.env.EMAIL_SENDER_FOOTER_NAME ,
      senderStreetAddress: process.env.EMAIL_SENDER_STREET_ADDRESS ,
      senderPlace: process.env.EMAIL_SENDER_PLACE ,
      senderPostCode: process.env.EMAIL_SENDER_POST_CODE ,
      senderVatOrTaxId: process.env.EMAIL_SENDER_VAT_OR_TAX_ID ,
      senderTelephone: process.env.EMAIL_SENDER_TELEPHONE ,
      senderEmailAddress: process.env.EMAIL_SENDER_EMAIL_ADDRESS ,
      senderWebAddress: process.env.EMAIL_SENDER_WEB_ADDRESS
    },
    closingData: {
      senderClosingName: process.env.EMAIL_SENDER_CLOSING_NAME 
    },
    emailFromAlias: process.env.EMAIL_FROM_ALIAS ?? process.env.EMAIL_SENDER_NAME ,
    emailFromAddress: process.env.EMAIL_FROM_ADDRESS ?? process.env.SMTP_USER,
    emailFrom: `"${process.env.EMAIL_SENDER_NAME }" <${process.env.SMTP_USER}>`,
    emailHost: process.env.SMTP_HOST,
    emailPort: process.env.SMTP_PORT,
    emailUser: process.env.SMTP_USER,
    emailPassword: process.env.SMTP_PASSWORD,
    pool: process.env.SMTP_POOL,
    maxConnections: process.env.SMTP_MAX_CONNECTIONS,
    maxMessages: process.env.SMTP_MAX_MESSAGES,
    rateDelta: process.env.SMTP_RATE_DELTA,
    rateLimit: process.env.SMTP_RATE_LIMIT,
    connectionTimeout: process.env.SMTP_CONNECTION_TIMEOUT,
    greetingTimeout: process.env.SMTP_GREETING_TIMEOUT,
    socketTimeout: process.env.SMTP_SOCKET_TIMEOUT,
    dnsTimeout: process.env.SMTP_DNS_TIMEOUT,
    maxRecipients: process.env.SMTP_MAX_RECIPIENTS,
    maxTemplateSize: process.env.EMAIL_MAX_TEMPLATE_SIZE,
    maxAttachmentSize: process.env.EMAIL_MAX_ATTACHMENT_SIZE,
    allowedContentTypes: process.env.EMAIL_ALLOWED_CONTENT_TYPES?.split(',').map(t => t.trim()),
    maxConcurrentDownloads: process.env.EMAIL_MAX_CONCURRENT_DOWNLOADS,
    downloadTimeout: process.env.EMAIL_DOWNLOAD_TIMEOUT,
    tlsMinVersion: process.env.SMTP_TLS_MIN_VERSION,
    rejectUnauthorized: process.env.SMTP_REJECT_UNAUTHORIZED,
    servername: process.env.SMTP_HOST,
    secure: process.env.SMTP_SECURE,
    requireTLS: process.env.SMTP_REQUIRE_TLS,
    messageIdDomain: process.env.SMTP_MESSAGE_ID_DOMAIN,
    htmlToTextOptions: {
      wordwrap: process.env.SMTP_WORDWRAP,
      preserveNewlines: process.env.SMTP_PRESERVE_NEWLINES,
      selectors: [
        { selector: "img", format: "skip" }
      ]
    }
  }
};

let currentConfig = configs.default;
let currentConfigKey: string = "default";
let customBranding: customBrandingData | null = null;

export function setConfig(configKey: keyof typeof configs): void {
  if (configs[configKey]) {
    currentConfig = configs[configKey];
    currentConfigKey = String(configKey);
  } else {
    throw new Error(`Config "${configKey}" not found`);
  }
}

export function setCustomBranding(brandingData: customBrandingData): void {
  customBranding = brandingData;
}

export function clearCustomBranding(): void {
  customBranding = null;
}

// Deep merge two plain objects. Arrays and non-objects from source overwrite target.
function deepMerge<T extends Record<string, any>>(target: T, source: T): T {
  const out: any = { ...target };
  for (const key of Object.keys(source || {})) {
    const sv = (source as any)[key];
    const tv = (target as any)[key];
    if (
      sv && typeof sv === "object" && !Array.isArray(sv) && tv && typeof tv === "object" && !Array.isArray(tv)
    ) {
      out[key] = deepMerge(tv, sv);
    } else if (sv !== undefined) {
      out[key] = sv;
    }
  }
  return out as T;
}

// Helper to format the RFC 5322 "From" value using alias and address
function formatFrom(alias?: string, address?: string): string | undefined {
  if (alias && address) return `"${alias}" <${address}>`;
  if (address) return address;
  if (alias) return alias;
  return undefined;
}

// Resolve a config by key, supporting optional `extends` (string or string[]) field.
// Merge order: default -> ...parents (in order) -> self
function resolveConfigChain(key: string, seen: Set<string> = new Set()): configNode {
  // Add current key to seen set to detect circular dependencies
  if (seen.has(key)) {
    throw new Error(`Circular config extension detected: ${Array.from(seen).join(" -> ")} -> ${key}`);
  }
  seen.add(key);

  const baseDefault = configs.default || {};
  const node = configs[key] || {};

  // Validate that the config exists
  if (key !== 'default' && !configs[key]) {
    throw new Error(`Config "${key}" not found`);
  }

  const parents = Array.isArray(node.extends)
    ? node.extends
    : node.extends
    ? [node.extends]
    : [];

  let merged = { ...baseDefault };
  
  // Process parent configurations
  for (const parentKey of parents) {
    if (!configs[parentKey]) {
      throw new Error(`Config extends "${parentKey}" not found for key "${key}"`);
    }
    
    // Create a new seen set for each parent to avoid false positives
    const parentSeen = new Set(seen);
    const resolvedParent = resolveConfigChain(parentKey, parentSeen);
    merged = deepMerge(merged, resolvedParent);
  }
  
  // Remove extends property from the final merged config to avoid confusion
  const { extends: _, ...nodeWithoutExtends } = node;
  merged = deepMerge(merged, nodeWithoutExtends);
  
  return merged;
}

export function validateConfig(config: any): void {
  const required = ['emailHost', 'emailPort', 'emailUser', 'emailPassword'];
  const missing = required.filter(key => !config[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required config: ${missing.join(', ')}`);
  }
}

export function getConfig(): emailTemplateConfig & { debug: boolean; emailFromAlias?: string; emailFromAddress?: string } {
  const resolved = resolveConfigChain(currentConfigKey);
  const alias = (process.env.EMAIL_FROM_ALIAS ?? process.env.EMAIL_SENDER_NAME) || resolved.emailFromAlias;
  const address = (process.env.EMAIL_FROM_ADDRESS ?? process.env.SMTP_USER) || resolved.emailFromAddress || resolved.emailUser;
  const computedFrom = formatFrom(alias, address) || resolved.emailFrom;
  const isTestEnv = String(process.env.NODE_ENV || '').toLowerCase() === 'test';

  // Derive performant defaults
  const poolFromEnv = exists(process.env.SMTP_POOL)
    ? ["true", "1", "yes"].includes(String(process.env.SMTP_POOL).toLowerCase())
    : undefined;
  const poolDefault = typeof resolved.pool === 'boolean' ? resolved.pool : (!isTestEnv); // enable pool by default outside of tests
  const pool = poolFromEnv !== undefined ? poolFromEnv : poolDefault;

  // When pooling is enabled and values are not provided, fall back to sensible defaults
  const maxConnectionsDefault = pool ? (Number.isFinite(Number(resolved.maxConnections)) ? Number(resolved.maxConnections) : 5) : resolved.maxConnections as any;
  const maxMessagesDefault = pool ? (Number.isFinite(Number(resolved.maxMessages)) ? Number(resolved.maxMessages) : 100) : resolved.maxMessages as any;

  // Keep single connection alive when not pooling (helps latency without opening many sockets)
  const keepAliveFromEnv = exists((process as any).env?.SMTP_KEEP_ALIVE)
    ? ["true", "1", "yes"].includes(String((process as any).env.SMTP_KEEP_ALIVE).toLowerCase())
    : undefined;
  const keepAlive = keepAliveFromEnv !== undefined ? keepAliveFromEnv : !pool; 

  const baseConfig = {
    ...resolved,
    // Ensure required fields are present with sane defaults
    templateFolderPath: String(resolved.templateFolderPath || path.resolve(__dirname, "..", "templates")),
    cssVariables: resolved.cssVariables || {},
    headerData: {
      // Preserve undefined when values are not provided to match test expectations
      logoSrc: process.env.EMAIL_LOGO_SRC ?? resolved?.headerData?.logoSrc,
      logoHref: process.env.EMAIL_LOGO_HREF ?? resolved?.headerData?.logoHref,
      logoAlt: process.env.EMAIL_LOGO_ALT ?? resolved?.headerData?.logoAlt,
    },
    footerData: {
      senderFooterName: String(process.env.EMAIL_SENDER_FOOTER_NAME ?? resolved?.footerData?.senderFooterName ?? ""),
      senderStreetAddress: String(process.env.EMAIL_SENDER_STREET_ADDRESS ?? resolved?.footerData?.senderStreetAddress ?? ""),
      senderPlace: String(process.env.EMAIL_SENDER_PLACE ?? resolved?.footerData?.senderPlace ?? ""),
      senderPostCode: String(process.env.EMAIL_SENDER_POST_CODE ?? resolved?.footerData?.senderPostCode ?? ""),
      // Preferred key first; if missing, fall back to legacy
      senderVatOrTaxId: String(
        process.env.EMAIL_SENDER_VAT_OR_TAX_ID
          ?? resolved?.footerData?.senderVatOrTaxId
          ?? ""
      ),
      senderTelephone: String(process.env.EMAIL_SENDER_TELEPHONE ?? resolved?.footerData?.senderTelephone ?? ""),
      senderEmailAddress: String(process.env.EMAIL_SENDER_EMAIL_ADDRESS ?? resolved?.footerData?.senderEmailAddress ?? ""),
      senderWebAddress: String(process.env.EMAIL_SENDER_WEB_ADDRESS ?? resolved?.footerData?.senderWebAddress ?? ""),
    },
    closingData: {
      senderClosingName: String(
        process.env.EMAIL_SENDER_CLOSING_NAME ?? resolved?.closingData?.senderClosingName ?? ""
      )
    },
    emailFromAlias: alias,
    emailFromAddress: address,
    emailFrom: computedFrom,
    emailHost: process.env.SMTP_HOST ?? resolved.emailHost,
    emailPort: process.env.SMTP_PORT ?? resolved.emailPort,
    emailUser: process.env.SMTP_USER ?? resolved.emailUser,
    emailPassword: process.env.SMTP_PASSWORD ?? resolved.emailPassword,
    pool,
    maxConnections: num(process.env.SMTP_MAX_CONNECTIONS, maxConnectionsDefault as any),
    maxMessages: num(process.env.SMTP_MAX_MESSAGES, maxMessagesDefault as any),
    rateDelta: num(process.env.SMTP_RATE_DELTA, resolved.rateDelta),
    rateLimit: num(process.env.SMTP_RATE_LIMIT, resolved.rateLimit),
    connectionTimeout: num(process.env.SMTP_CONNECTION_TIMEOUT, resolved.connectionTimeout),
    greetingTimeout: num(process.env.SMTP_GREETING_TIMEOUT, resolved.greetingTimeout),
    socketTimeout: num(process.env.SMTP_SOCKET_TIMEOUT, resolved.socketTimeout),
    dnsTimeout: num(process.env.SMTP_DNS_TIMEOUT, resolved.dnsTimeout),
    maxRecipients: num(process.env.SMTP_MAX_RECIPIENTS, resolved.maxRecipients),
    maxTemplateSize: num(process.env.EMAIL_MAX_TEMPLATE_SIZE, resolved.maxTemplateSize),
    maxAttachmentSize: num(process.env.EMAIL_MAX_ATTACHMENT_SIZE, resolved.maxAttachmentSize),
    allowedContentTypes: process.env.EMAIL_ALLOWED_CONTENT_TYPES?.split(',').map(t => t.trim()) || resolved.allowedContentTypes,
    tlsMinVersion: process.env.SMTP_TLS_MIN_VERSION || resolved.tlsMinVersion,
    rejectUnauthorized: exists(process.env.SMTP_REJECT_UNAUTHORIZED)
      ? ["true", "1", "yes"].includes(String(process.env.SMTP_REJECT_UNAUTHORIZED).toLowerCase())
      : resolved.rejectUnauthorized,
    servername: process.env.SMTP_HOST ?? resolved.servername,
    secure: exists(process.env.SMTP_SECURE)
      ? ["true", "1", "yes"].includes(String(process.env.SMTP_SECURE).toLowerCase())
      : resolved.secure,
    requireTLS: exists(process.env.SMTP_REQUIRE_TLS)
      ? ["true", "1", "yes"].includes(String(process.env.SMTP_REQUIRE_TLS).toLowerCase())
      : resolved.requireTLS,
    messageIdDomain: process.env.SMTP_MESSAGE_ID_DOMAIN || resolved.messageIdDomain,
    keepAlive,
    htmlToTextOptions: resolved.htmlToTextOptions,
    // Resolve debug flag from env or fallback to resolved config
    debug: exists(process.env.SMTP_DEBUG)
      ? ["true", "1", "yes"].includes(String(process.env.SMTP_DEBUG).toLowerCase())
      : (resolved.debug ?? false)
  };

  // Apply custom branding if available
  if (customBranding) {
    return {
      ...baseConfig,
      headerData: {
        ...baseConfig.headerData,
        logoSrc: customBranding.logoSrc || baseConfig.headerData.logoSrc,
        logoHref: customBranding.logoHref || baseConfig.headerData.logoHref,
        logoAlt: customBranding.logoAlt || baseConfig.headerData.logoAlt
      },
      footerData: {
        ...baseConfig.footerData,
        senderFooterName: customBranding.senderFooterName || baseConfig.footerData.senderFooterName,
        senderStreetAddress: customBranding.senderStreetAddress || baseConfig.footerData.senderStreetAddress,
        senderPlace: customBranding.senderPlace || baseConfig.footerData.senderPlace,
        senderPostCode: customBranding.senderPostCode || baseConfig.footerData.senderPostCode,
        senderVatOrTaxId:
          customBranding.senderVatOrTaxId
            || baseConfig.footerData.senderVatOrTaxId,
        senderTelephone: customBranding.senderTelephone || baseConfig.footerData.senderTelephone,
        senderEmailAddress: customBranding.senderEmailAddress || baseConfig.footerData.senderEmailAddress,
        senderWebAddress: customBranding.senderWebAddress || baseConfig.footerData.senderWebAddress
      },
      closingData: {
        ...baseConfig.closingData,
        senderClosingName: customBranding.senderClosingName || baseConfig.closingData.senderClosingName
      }
    };
  }

  return baseConfig;
}

/**
 * Resolve branding data by merging provided branding overrides with the base config.
 * This function does NOT mutate global branding state.
 */
export function resolveBranding(
  branding?: Partial<brandingData> | null,
  base?: emailTemplateConfig
): { 
  headerData: emailTemplateConfig['headerData']; 
  footerData: emailTemplateConfig['footerData']; 
  closingData: emailTemplateConfig['closingData']; 
} {
  const baseConfig = base ?? getConfig();
  const b = branding ?? {};

  const headerData = {
    ...baseConfig.headerData,
    ...(b.logoSrc !== undefined ? { logoSrc: b.logoSrc } : {}),
    ...(b.logoHref !== undefined ? { logoHref: b.logoHref } : {}),
    ...(b.logoAlt !== undefined ? { logoAlt: b.logoAlt } : {}),
  };

  const footerData = {
    ...baseConfig.footerData,
    ...(b.senderFooterName !== undefined ? { senderFooterName: b.senderFooterName } : {}),
    ...(b.senderStreetAddress !== undefined ? { senderStreetAddress: b.senderStreetAddress } : {}),
    ...(b.senderPlace !== undefined ? { senderPlace: b.senderPlace } : {}),
    ...(b.senderPostCode !== undefined ? { senderPostCode: b.senderPostCode } : {}),
    ...(b.senderVatOrTaxId !== undefined ? { senderVatOrTaxId: b.senderVatOrTaxId } : {}),
    ...(b.senderTelephone !== undefined ? { senderTelephone: b.senderTelephone } : {}),
    ...(b.senderEmailAddress !== undefined ? { senderEmailAddress: b.senderEmailAddress } : {}),
    ...(b.senderWebAddress !== undefined ? { senderWebAddress: b.senderWebAddress } : {}),
  };

  const closingData = {
    ...baseConfig.closingData,
    ...(b.senderClosingName !== undefined ? { senderClosingName: b.senderClosingName } : {}),
  };

  return { headerData, footerData, closingData };
}

/**
 * Validate configuration structure to prevent common issues
 */
function validateConfigStructure(configKey: string, config: configNode): void {
  // Check for self-reference in extends
  if (config.extends) {
    const parents = Array.isArray(config.extends) ? config.extends : [config.extends];
    if (parents.includes(configKey)) {
      throw new Error(`Config "${configKey}" cannot extend itself`);
    }
  }
  
  // Validate required fields if this is a complete config (not just extending)
  if (!config.extends && configKey !== 'default') {
    const requiredFields = ['emailHost', 'emailPort', 'emailUser', 'emailPassword'];
    const missingFields = requiredFields.filter(field => !config[field] && !process.env[`SMTP_${field.replace('email', '').toUpperCase()}`]);
    
    if (missingFields.length > 0) {
      console.warn(`Config "${configKey}" is missing required fields: ${missingFields.join(', ')}. These should be provided via environment variables or config.`);
    }
  }
}

export function addConfig(configKey: string): void {
  configs[configKey] = {};
}

export function updateConfig(configKey: string, config: Partial<emailTemplateConfig>): void {
  if (configs[configKey]) {
    const updatedConfig = {
      ...configs.default,
      ...configs[configKey],
      ...config
    };

    if (config.cssVariables) {
      updatedConfig.cssVariables = {
        ...configs.default?.cssVariables,
        ...configs[configKey]?.cssVariables,
        ...config.cssVariables
      };
    }

    if (config.headerData) {
      updatedConfig.headerData = {
        ...configs.default?.headerData,
        ...configs[configKey]?.headerData,
        ...config.headerData
      };
    }

    if (config.footerData) {
      updatedConfig.footerData = {
        ...configs.default?.footerData,
        ...configs[configKey]?.footerData,
        ...config.footerData
      };
    }

    if (config.closingData) {
      updatedConfig.closingData = {
        ...configs.default?.closingData,
        ...configs[configKey]?.closingData,
        ...config.closingData
      };
    }

    // Validate the updated configuration
    validateConfigStructure(configKey, updatedConfig);
    
    configs[configKey] = updatedConfig;
  } else {
    throw new Error(`Config "${configKey}" not found. Use addConfig first.`);
  }
}

function exists(v: unknown): boolean {
  return !(v === undefined || v === null || v === "");
}

function num(v: any, fallback: number): number {
  if (!exists(v)) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}