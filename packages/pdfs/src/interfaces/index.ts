import type {
  ContentFileName,
  InvoiceContentVariables,
  CreditNoteContentVariables,
  PaymentReminderContentVariables,
  LetterContentVariables,
} from "../schemas";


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
// Template parameters interface
export interface TemplateParams {
  contentFileName: ContentFileName;
  contentVariables:
    | InvoiceContentVariables
    | CreditNoteContentVariables
    | PaymentReminderContentVariables
    | LetterContentVariables;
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
