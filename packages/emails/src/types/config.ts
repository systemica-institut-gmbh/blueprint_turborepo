// Base email configuration that must be provided
export interface EmailConfigBase {
  emailHost: string;
  emailPort: number;
  emailUser: string;
  emailPassword: string;
  emailFrom: string;
  templateFolderPath: string;
}

// Optional configuration with sensible defaults
export interface EmailConfigOptional {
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
export type EmailConfig = EmailConfigBase & EmailConfigOptional;

// Validation result type
export interface ConfigValidationResult {
  isValid: boolean;
  errors: string[];
}

// Configuration options for the email module
export interface EmailModuleOptions {
  // If true, the module will throw an error if validation fails
  strictMode?: boolean;
  // If true, the module will log warnings for non-critical issues
  verbose?: boolean;
  // Custom validation function
  validate?: (config: EmailConfig) => ConfigValidationResult;
  // Environment variables prefix (default: 'EMAIL_')
  envPrefix?: string;
}

export interface EmailTemplateConfig {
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
    // Preferred casing
    senderVatOrTaxId: string;
    // Backward-compat casing used in some modules
    senderVATorTaxID?: string;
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

export interface EmailConfigOptions {
  env?: Partial<EmailTemplateConfig>;
  customBranding?: Partial<EmailTemplateConfig>;
}
