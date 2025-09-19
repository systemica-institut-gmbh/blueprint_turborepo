// import path from "path";
import type { BrandingData } from "../interfaces/branding";
import type { EmailTemplateConfig } from "../types/config";
import path from "path";

// Legacy configuration system (maintained for backward compatibility)
export const configs: Record<string, any> = {
  default: {
    // Global debug switch for the emails package
    // Set via env SMTP_DEBUG=true|1|yes to enable verbose logs
    debug: false,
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
      // Populate both preferred and legacy casing for VAT/Tax ID
      senderVatOrTaxId: process.env.EMAIL_SENDER_VAT_OR_TAX_ID ,
      senderVATorTaxID: process.env.EMAIL_SENDER_VAT_OR_TAX_ID ,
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
let customBranding: Record<string, any> | null = null;

export function setConfig(configKey: keyof typeof configs): void {
  if (configs[configKey]) {
    currentConfig = configs[configKey];
    currentConfigKey = String(configKey);
  } else {
    throw new Error(`Config "${configKey}" not found`);
  }
}

export function setCustomBranding(brandingData: Record<string, any>): void {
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
function resolveConfigChain(key: string, seen: Set<string> = new Set()): Record<string, any> {
  const baseDefault = configs.default || {};
  const node = configs[key] || {};

  const parents = Array.isArray(node.extends)
    ? node.extends
    : node.extends
    ? [node.extends]
    : [];

  let merged = { ...baseDefault };
  for (const p of parents) {
    if (seen.has(p)) {
      throw new Error(`Circular config extension detected: ${Array.from(seen).join(" -> ")} -> ${p}`);
    }
    seen.add(p);
    if (!configs[p]) {
      throw new Error(`Config extends "${p}" not found for key "${key}"`);
    }
    const resolvedParent = resolveConfigChain(p, seen);
    merged = deepMerge(merged, resolvedParent);
  }
  merged = deepMerge(merged, node);
  return merged;
}

export function getConfig(): EmailTemplateConfig & { debug: boolean; emailFromAlias?: string; emailFromAddress?: string } {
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
          ?? resolved?.footerData?.senderVATorTaxID
          ?? ""
      ),
      // Keep legacy key too for backward compatibility
      senderVATorTaxID: String(
        process.env.EMAIL_SENDER_VAT_OR_TAX_ID
          ?? resolved?.footerData?.senderVATorTaxID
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
        // Preferred casing
        senderVatOrTaxId:
          customBranding.senderVatOrTaxId
            || customBranding.senderVATorTaxID
            || baseConfig.footerData.senderVatOrTaxId
            || baseConfig.footerData.senderVATorTaxID,
        // Legacy casing (kept for backward compatibility)
        senderVATorTaxID:
          customBranding.senderVATorTaxID
            || customBranding.senderVatOrTaxId
            || baseConfig.footerData.senderVATorTaxID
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
  branding?: Partial<BrandingData> | null,
  base?: any
): { headerData: any; footerData: any; closingData: any } {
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
    // Support both preferred and legacy casing for overrides
    ...(b.senderVATorTaxID !== undefined ? { senderVATorTaxID: b.senderVATorTaxID } : {}),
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

export function addConfig(configKey: string): void {
  configs[configKey] = {};
}

export function updateConfig(configKey: string, config: Record<string, any>): void {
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