// Base email configuration that must be provided
export interface emailConfigBase {
  emailHost: string;
  emailPort: number;
  emailUser: string;
  emailPassword: string;
  emailFrom: string;
  templateFolderPath: string;
}

// Optional configuration with sensible defaults
export interface emailConfigOptional {
  pool?: boolean;
  maxConnections?: number;
  maxMessages?: number;
  rateDelta?: number;
  rateLimit?: number;
  connectionTimeout?: number;
  greetingTimeout?: number;
  socketTimeout?: number;
  secure?: boolean;
  requireTLS?: boolean;
  tlsMinVersion?: string;
  rejectUnauthorized?: boolean;
  servername?: string;
  messageIdDomain?: string;
  htmlToTextOptions?: {
    wordwrap?: number | false | null;
    preserveNewlines?: boolean;
    selectors?: Array<{ selector: string; format: string }>;
  };
  // Additional custom properties
  [key: string]: any;
}

// Complete email configuration
export type emailConfig = emailConfigBase & emailConfigOptional;

// Validation result type
export interface configValidationResult {
  isValid: boolean;
  errors: string[];
}

// Configuration options for the email module
export interface emailModuleOptions {
  // If true, the module will throw an error if validation fails
  strictMode?: boolean;
  // If true, the module will log warnings for non-critical issues
  verbose?: boolean;
  // Custom validation function
  validate?: (config: emailConfig) => configValidationResult;
  // Environment variables prefix (default: 'EMAIL_')
  envPrefix?: string;
}

export interface emailTemplateConfig {
  // Template and Styling
  templateFolderPath: string;
  cssVariables: Record<string, string>;
  
  // Header Data
  headerData: {
    logoSrc: string;
    logoHref: string;
    logoAlt: string;
  };
  
  // Footer Data
  footerData: {
    senderFooterName: string;
    senderStreetAddress: string;
    senderPlace: string;
    senderPostCode: string;
    // Tax identification
    senderVatOrTaxId: string;
    senderTelephone: string;
    senderEmailAddress: string;
    senderWebAddress: string;
  };
  
  // Closing Data
  closingData: {
    senderClosingName: string;
  };
  
  // SMTP Configuration
  emailFrom: string;
  emailHost: string;
  emailPort: number;
  emailUser: string;
  emailPassword: string;
  
  // Connection Settings
  pool?: boolean;
  maxConnections?: number;
  maxMessages?: number;
  rateDelta?: number;
  rateLimit?: number;
  
  // Timeout Settings
  connectionTimeout?: number;
  greetingTimeout?: number;
  socketTimeout?: number;
  dnsTimeout?: number;
  
  // Recipient Settings
  maxRecipients?: number;
  
  // Template Settings
  maxTemplateSize?: number;
  
  // Attachment Settings
  maxAttachmentSize?: number;
  allowedContentTypes?: string[];
  maxConcurrentDownloads?: number;
  downloadTimeout?: number;
  // Retry configuration
  retryConfig?: {
    maxAttempts?: number;
    baseDelayMs?: number;
    maxDelayMs?: number;
    jitterFactor?: number; // 0-1, where 0 means no jitter, 1 means full jitter
  };
  // Security Settings
  secure?: boolean;
  requireTLS?: boolean;
  tlsMinVersion?: string;
  rejectUnauthorized?: boolean;
  servername?: string;
  messageIdDomain?: string;
  
  // HTML to Text Options
  htmlToTextOptions?: {
    wordwrap?: number | boolean | null;
    preserveNewlines?: boolean;
    selectors?: Array<{ selector: string; format: string }>;
  };
  
  // Allow additional properties for flexibility
  [key: string]: any;
}

export interface emailConfigOptions {
  env?: Partial<emailTemplateConfig>;
  customBranding?: Partial<emailTemplateConfig>;
}


export interface configNode {
  extends?: string | string[];
  [key: string]: any;
}

export interface configRegistry {
  [key: string]: configNode;
}

export interface customBrandingData {
  logoSrc?: string;
  logoHref?: string;
  logoAlt?: string;
  senderFooterName?: string;
  senderStreetAddress?: string;
  senderPlace?: string;
  senderPostCode?: string;
  senderVatOrTaxId?: string;
  senderTelephone?: string;
  senderEmailAddress?: string;
  senderWebAddress?: string;
  senderClosingName?: string;
}
