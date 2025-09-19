// import path from "path";
import type { BrandingData } from "../interfaces/branding";
import path from "path";

// Legacy configuration system (maintained for backward compatibility)
export const configs: Record<string, any> = {
  default: {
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
      "--background-color": "#FFFFFF"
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
      senderVATorTaxID: process.env.EMAIL_SENDER_VAT_OR_TAX_ID,
      senderTelephone: process.env.EMAIL_SENDER_TELEPHONE ,
      senderEmailAddress: process.env.EMAIL_SENDER_EMAIL_ADDRESS ,
      senderWebAddress: process.env.EMAIL_SENDER_WEB_ADDRESS
    },
    closingData: {
      senderClosingName: process.env.EMAIL_SENDER_CLOSING_NAME 
    },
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
let customBranding: Record<string, any> | null = null;

export function setConfig(configKey: keyof typeof configs): void {
  if (configs[configKey]) {
    currentConfig = configs[configKey];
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

export function getConfig() {
  const baseConfig = {
    ...currentConfig,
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
      senderVATorTaxID: process.env.EMAIL_SENDER_VAT_OR_TAX_ID,
      senderTelephone: process.env.EMAIL_SENDER_TELEPHONE ,
      senderEmailAddress: process.env.EMAIL_SENDER_EMAIL_ADDRESS ,
      senderWebAddress: process.env.EMAIL_SENDER_WEB_ADDRESS
    },
    closingData: {
      senderClosingName: process.env.EMAIL_SENDER_CLOSING_NAME 
    },
    emailFrom: `"${process.env.EMAIL_SENDER_NAME || 'Psyscreen'}" <${process.env.SMTP_USER}>`,
    emailHost: process.env.SMTP_HOST ?? currentConfig.emailHost,
    emailPort: process.env.SMTP_PORT ?? currentConfig.emailPort,
    emailUser: process.env.SMTP_USER ?? currentConfig.emailUser,
    emailPassword: process.env.SMTP_PASSWORD ?? currentConfig.emailPassword,
    pool: exists(process.env.SMTP_POOL)
      ? ["true", "1", "yes"].includes(String(process.env.SMTP_POOL).toLowerCase())
      : currentConfig.pool,
    maxConnections: num(process.env.SMTP_MAX_CONNECTIONS, currentConfig.maxConnections),
    maxMessages: num(process.env.SMTP_MAX_MESSAGES, currentConfig.maxMessages),
    rateDelta: num(process.env.SMTP_RATE_DELTA, currentConfig.rateDelta),
    rateLimit: num(process.env.SMTP_RATE_LIMIT, currentConfig.rateLimit),
    connectionTimeout: num(process.env.SMTP_CONNECTION_TIMEOUT, currentConfig.connectionTimeout),
    greetingTimeout: num(process.env.SMTP_GREETING_TIMEOUT, currentConfig.greetingTimeout),
    socketTimeout: num(process.env.SMTP_SOCKET_TIMEOUT, currentConfig.socketTimeout),
    tlsMinVersion: process.env.SMTP_TLS_MIN_VERSION || currentConfig.tlsMinVersion,
    rejectUnauthorized: exists(process.env.SMTP_REJECT_UNAUTHORIZED)
      ? ["true", "1", "yes"].includes(String(process.env.SMTP_REJECT_UNAUTHORIZED).toLowerCase())
      : currentConfig.rejectUnauthorized,
    servername: process.env.SMTP_HOST ?? currentConfig.servername,
    secure: exists(process.env.SMTP_SECURE)
      ? ["true", "1", "yes"].includes(String(process.env.SMTP_SECURE).toLowerCase())
      : currentConfig.secure,
    requireTLS: exists(process.env.SMTP_REQUIRE_TLS)
      ? ["true", "1", "yes"].includes(String(process.env.SMTP_REQUIRE_TLS).toLowerCase())
      : currentConfig.requireTLS,
    messageIdDomain: process.env.SMTP_MESSAGE_ID_DOMAIN || currentConfig.messageIdDomain,
    htmlToTextOptions: currentConfig.htmlToTextOptions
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
        senderVATorTaxID: customBranding.senderVATorTaxID || baseConfig.footerData.senderVATorTaxID,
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