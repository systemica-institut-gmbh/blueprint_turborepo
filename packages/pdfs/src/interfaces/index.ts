export type TemplateCache = {
  baseHtml: string;
  logoHtml: string;
  footerTemplate: string;
  compiledFooterHtml: string;
  styleCss: string;
};

export interface CachedAsset {
  data: {
    compiledSsr: string;
    compiledHeader?: string;
    compiledFooter?: string;
    compiledLogo?: string;
    combinedCss: string;
  };
  lastAccessed: number;
  createdAt: number;
  expiresAt: number;
}

type InvoicePaymentMethod = "SEPA" | "invoiceSettled";
export interface InvoiceContentVariables {
  contentFileName: "invoice";
  logoUrl?: string;
  sellerDetails?: {
    companyName?: string;
    streetAddress?: string;
    postalCode?: string;
    city?: string;
    phone?: string;
    country?: string;
    vatId?: string;
    bank?: string;
    iban?: string;
    bic?: string;
    paymentMethod?: InvoicePaymentMethod;
    invoiceQrCode?: string;
  };
  buyerDetails?: {
    companyName?: string;
    firstName?: string;
    surName?: string;
    streetAddress?: string;
    houseNumber?: string;
    postalCode?: string;
    city?: string;
    country?: string;
    vatId?: string;
  };
  shippingAddress?: {
    companyName?: string;
    firstName?: string;
    surName?: string;
    streetAddress?: string;
    houseNumber?: string;
    postalCode?: string;
    city?: string;
    country?: string;
  };
  invoiceDetails: {
    invoiceNumber: string;
    invoiceDate: string;
    dueDays?: string;
    contact?: string[] | string;
    clientNumber?: string;
    orderNumber?: string;
  };
  invoiceLineItems: Array<{
    description: string;
    quantity: string;
    unitPrice: string;
    discount: string;
    vat: string;
    lineTotal: string;
  }>;
}
export interface CreditNoteContentVariables {
  contentFileName: "creditNote";
  logoUrl?: string;
  sellerDetails?: {
    companyName?: string;
    streetAddress?: string;
    postalCode?: string;
    city?: string;
    phone?: string;
    country?: string;
    vatId?: string;
    bank?: string;
    iban?: string;
    bic?: string;
    paymentMethod?: "creditNote";
    invoiceQrCode?: string;
  };
  buyerDetails?: {
    companyName?: string;
    firstName?: string;
    surName?: string;
    streetAddress?: string;
    houseNumber?: string;
    postalCode?: string;
    city?: string;
    country?: string;
    vatId?: string;
  };
  shippingAddress?: {
    companyName?: string;
    firstName?: string;
    surName?: string;
    streetAddress?: string;
    houseNumber?: string;
    postalCode?: string;
    city?: string;
    country?: string;
  };
  creditNoteDetails: {
    invoiceNumber: string;
    invoiceDate: string;
    dueDays?: string;
    contact?: string[] | string;
    clientNumber?: string;
    orderNumber?: string;
    creditNoteNumber: string;
  };
  creditNoteLineItems: Array<{
    description: string;
    quantity: string;
    unitPrice: string;
    discount: string;
    vat: string;
    lineTotal: string;
  }>;
}
export interface StandardContentVariables {
  contentFileName: "standard";
  contextHead: string;
  contextBody: string;
  logoUrl?: string;
  sellerDetails?: {
    companyName?: string;
    streetAddress?: string;
    postalCode?: string;
    city?: string;
    phone?: string;
    vatId?: string;
    invoiceQrCode?: string;
  };
  buyerDetails?: {
    companyName?: string;
    firstName?: string;
    surName?: string;
    streetAddress?: string;
    houseNumber?: string;
    postalCode?: string;
    city?: string;
  };
  documentType: string;
  documentReferenceNumber: string;
  headerDetails: Array<{
    label: string;
    value: string;
  }>;
}
export interface PaymentReminderContentVariables {
  contentFileName: "paymentReminder";
  logoUrl?: string;
  sellerDetails?: {
    companyName?: string;
    streetAddress?: string;
    postalCode?: string;
    city?: string;
    phone?: string;
    vatId?: string;
    bank?: string;
    iban?: string;
    bic?: string;
    invoiceQrCode?: string;
    paymentReminderQrCode?: string;
  };
  buyerDetails?: {
    companyName?: string;
    firstName?: string;
    surName?: string;
    streetAddress?: string;
    houseNumber?: string;
    postalCode?: string;
    city?: string;
  };
  paymentReminderDetails: {
    paymentReminderDate: string;
    invoiceNumber: string;
    invoiceDate: string;
    dueDays: string;
    contact?: string;
    invoiceTotal: string;
    paymentReminderTotal?: string;
    paymenentReminderId?: string;
    paymentReminderReferenceNumber: string;
    addPaymentReminderCost?: boolean;
  };
}
export interface TemplateParams {
  contentFileName: "invoice" | "paymentReminder" | "creditNote" | "standard";
  contentVariables:
    | InvoiceContentVariables
    | PaymentReminderContentVariables
    | CreditNoteContentVariables
    | StandardContentVariables;
}

export interface CreateProcessorParams {
  pdfFormat?: "portrait" | "landscape";
  template: TemplateParams;
}

export interface RenderPdfProcessorParams {
  template: TemplateParams;
  pdfFormat: "portrait" | "landscape";
  margin?: {
    top: string;
    bottom: string;
    right?: string;
    left?: string;
  } | null;
}

export interface RenderPdfResult {
  htmlContent: string;
  footer: string;
  header?: string;
  headerLogo: string;
  footerWithoutFirstPageComponents?: string;
}

export interface FilenameAnnotationStyle {
  /** X coordinate for filename text placement (default: 70) */
  x?: number;
  /** Y coordinate for filename text placement (default: 820) */
  y?: number;
  /** Font size for filename text (default: 10) */
  fontSize?: number;
  /** Text color in RGB format (default: rgb(1, 0, 0) - red) */
  color?: { r: number; g: number; b: number };
  /** Custom font path (optional - uses Inter Medium if available) */
  fontPath?: string;
}

export interface MergePdfProcessorParams {
  inputFilePaths: string[] | string;
  outputFilePath: string;
  outputType?: "base64" | "file" | "buffer";
  /**
   * Array of original filenames to display as annotations on each merged PDF.
   * Should match the order of inputFilePaths. If provided, filenames will be
   * added at the top of each page of the corresponding PDF.
   */
  originalFilenameAnnotations?: string[];
  /**
   * Styling options for filename annotations. Only used when originalFilenameAnnotations is provided.
   */
  annotationStyle?: FilenameAnnotationStyle;
}
