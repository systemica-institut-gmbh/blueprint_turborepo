export interface BrandingData {
  logoSrc?: string;
  logoHref?: string;
  logoAlt?: string;
  senderFooterName?: string;
  senderStreetAddress?: string;
  senderPlace?: string;
  senderPostCode?: string;
  senderVATorTaxID?: string;
  senderTelephone?: string;
  senderEmailAddress?: string;
  senderWebAddress?: string;
  senderClosingName?: string;
}

export type BrandingOverrides = BrandingData | null;
