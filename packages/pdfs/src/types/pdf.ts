import type { ContentFileName } from "../schemas/templateParameters";
import type { InvoiceContentVariables } from "../schemas/documents/invoice";
import type { CreditNoteContentVariables } from "../schemas/documents/creditNote";
import type { PaymentReminderContentVariables } from "../schemas/documents/paymentReminder";
import type { LetterContentVariables } from "../schemas/documents/letter";

export type TemplateCache = {
  baseHtml: string;
  logoHtml: string;
  footerTemplate: string;
  compiledFooterHtml: string;
  styleCss: string;
};

// Template parameters type
export type TemplateParams = {
  contentFileName: ContentFileName;
  contentVariables:
    | InvoiceContentVariables
    | CreditNoteContentVariables
    | PaymentReminderContentVariables
    | LetterContentVariables;
};

export type CreateProcessorParams = {
  pdfFormat?: "portrait" | "landscape";
  template: TemplateParams;
  theme?: import("@repo/design-system").Theme;
};

export type RenderPdfProcessorParams = {
  pdfFormat: "portrait" | "landscape";
  renderResult: RenderPdfResult;
};

export type RenderPdfResult = {
  htmlContent: string;
  footer: string;
  header?: string;
  headerLogo: string;
  footerWithoutFirstPageComponents?: string;
};

export type FilenameAnnotationStyle = {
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
};

export type MergePdfProcessorParams = {
  inputFilePaths: string[] | string;
  outputFilePath?: string;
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
};

export type PdfPageStructure = {
  pageCount: number;
  isSinglePage: boolean;
};

export type PdfConfig = {
  templateFolderPath: string;
  cssVariables: Record<string, string>;
  MAX_BROWSER_AGE_MS: number;
  MAX_BROWSER_USAGE: number;
  MAX_PAGE_POOL_SIZE: number;
  FORMAT: string;
  ORIENTATION: {
    PORTRAIT: string;
    LANDSCAPE: string;
  };
  PDF_OPTIONS: {
    printBackground: boolean;
    preferCSSPageSize: boolean;
    displayHeaderFooter: boolean;
  };
  BROWSER: {
    HEADLESS: boolean;
  };
  TIMEZONE: string;
  CACHE: {
    MAX_SIZE: number;
    TTL_MS: number;
  };
};