export interface brandingData {
  // Logo properties
  logoSrc?: string;
  logoHref?: string;
  logoAltText?: string;
  logoWidth?: number;
  logoHeight?: number;
  logoAlt?: string; // Added missing logoAlt property

  // Color properties
  primaryColor?: string;
  secondaryColor?: string;
  backgroundColor?: string;
  textColor?: string;
  
  // CSS variables for email theming
  cssVariables?: Record<string, string>;

  // Text content
  companyName?: string;
  companyAddress?: string;
  companyWebsite?: string;
  
  // Sender information
  senderName?: string;
  senderTitle?: string;
  senderClosingName?: string;
  senderFooterName?: string;
  senderStreetAddress?: string;
  senderPlace?: string;
  senderPostCode?: string;
  // Preferred casing
  senderVatOrTaxId?: string;
  senderVATorTaxID?: string;
  senderTelephone?: string;
  senderEmailAddress?: string;
  senderWebAddress?: string;
}

export type BrandingOverrides = brandingData | null;
