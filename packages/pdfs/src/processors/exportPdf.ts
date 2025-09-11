import { chromium, type Browser, type Page } from "playwright-chromium";
import sodium from "libsodium-wrappers";
import type { RenderPdfProcessorParams, RenderPdfResult } from "../interfaces";
import { getConfig } from "../configs";
import { setupRequestInterception, calculateDynamicMargins } from "../utils";

const pdfConfig = getConfig();

let browserInstance: Browser | null = null;
let browserLaunchTime = 0;
let browserUsageCount = 0;
const MAX_BROWSER_AGE_MS = pdfConfig.MAX_BROWSER_AGE_MS ?? 60 * 60 * 1000; // 1 hour
const MAX_BROWSER_USAGE = pdfConfig.MAX_BROWSER_USAGE ?? 1000; // e.g., recycle after 1000 PDFs

/**
 * Recycles the browser instance if it exceeds age or usage limits.
 */
async function recycleBrowserIfNeeded(): Promise<void> {
  const now = Date.now();
  if (
    browserInstance &&
    (now - browserLaunchTime > MAX_BROWSER_AGE_MS ||
      browserUsageCount >= MAX_BROWSER_USAGE)
  ) {
    console.info("Recycling browser instance due to age/usage limits.");
    await browserInstance.close();
    browserInstance = null;
    browserUsageCount = 0;
  }
}

/**
 * Returns a persistent browser instance, recycling if needed.
 */
async function getBrowserInstance(): Promise<Browser> {
  await recycleBrowserIfNeeded();
  if (!browserInstance) {
    console.info("Launching new persistent Playwright browser instance.");
    browserInstance = await chromium.launch({
      headless: true,
      // executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium-browser",
      args: [
        "--no-sandbox",
        "--disable-gpu",
        "--disable-dev-shm-usage",
        "--disable-background-networking",
        "--disable-background-timer-throttling",
        "--disable-breakpad",
        "--disable-client-side-phishing-detection",
        "--disable-component-update",
        "--disable-default-apps",
        "--disable-extensions",
        "--disable-hang-monitor",
        "--disable-popup-blocking",
        "--disable-prompt-on-repost",
        "--disable-sync",
        "--disable-translate",
        "--metrics-recording-only",
        "--safebrowsing-disable-auto-update",
        "--font-render-hinting=none",
      ],
    });
    browserLaunchTime = Date.now();
    browserUsageCount = 0;
  }
  return browserInstance;
}

const pagePool: Page[] = [];

/**
 * Returns an available Page from the pool or creates a new one.
 */
async function getPage(): Promise<Page> {
  if (pagePool.length > 0) {
    console.info("Reusing page from pool.");
    return pagePool.pop()!;
  }
  const browser = await getBrowserInstance();
  console.info("Creating new page.");
  return await browser.newPage();
}

/**
 * Releases a page back into the pool after resetting it.
 */
async function releasePage(page: Page): Promise<void> {
  try {
    // Navigate to a blank page to reset state
    await page.goto("about:blank", { waitUntil: "domcontentloaded" });
    pagePool.push(page);
  } catch (err) {
    console.error(`Failed to reset page; closing it: ${err}`);
    await page.close();
  }
}

const pdfRenderCache: Map<string, RenderPdfResult> = new Map();

/**
 * Generates a SHA‑256 hash based on the template and pdfFormat using libsodium.
 */
function generateCacheKey(template: any, pdfFormat: string): string {
  const data = JSON.stringify({ template, pdfFormat });
  if (!sodium.ready) {
    throw new Error("libsodium is not ready");
  }
  const dataBytes = sodium.from_string(data);
  const hashBytes = sodium.crypto_generichash(32, dataBytes);
  return sodium.to_hex(hashBytes);
}

/**
 * Creates PDF options with values from constants configuration
 *
 * @param pdfFormat - The PDF format (portrait/landscape)
 * @param header - The header template
 * @param footer - The footer template
 * @param margin - The margin configuration
 * @returns PDF options object
 */
function getPdfOptions(
  pdfFormat: string,
  header?: string,
  footer?: string,
  margin?: any
): Parameters<Page["pdf"]>[0] {
  return {
    format: pdfConfig.FORMAT,
    landscape: pdfFormat === pdfConfig.ORIENTATION.LANDSCAPE,
    displayHeaderFooter: pdfConfig.PDF_OPTIONS.displayHeaderFooter,
    footerTemplate: footer || "<div></div>",
    headerTemplate: header || "<div></div>",
    margin: margin || { top: "0px", bottom: "0px" },
    printBackground: pdfConfig.PDF_OPTIONS.printBackground,
    preferCSSPageSize: pdfConfig.PDF_OPTIONS.preferCSSPageSize,
  };
}

/**
 * Generates a PDF based on provided parameters.
 * Supports:
 * - Directly supplied HTML templates (bypassing the render processor)
 * - Cached rendered output from renderPdfProcessor
 * - Persistent browser instance and page pooling using Playwright with minimal Chromium
 *
 * @param params - Parameters for generating the PDF.
 * @returns A Promise resolving to the generated PDF as a Buffer.
 * @throws An error if PDF generation fails.
 */
export const generatePdfProcessor = async ({
  template,
  pdfFormat = "portrait",
  renderResult,
  margin,
}: RenderPdfProcessorParams & {
  renderResult: RenderPdfResult;
}): Promise<Buffer | null> => {
  let page: Page | null = null;
  try {
    const cacheKey = generateCacheKey(template, pdfFormat);

    if (pdfRenderCache.has(cacheKey)) {
      console.info("Using cached rendered HTML template.");
      renderResult = pdfRenderCache.get(cacheKey)!;
    } else {
      console.info("Rendering HTML template via renderPdfProcessor.");
      pdfRenderCache.set(cacheKey, renderResult);
    }

    const {
      htmlContent: html,
      footer,
      header,
      footerWithoutFirstPageComponents,
    } = renderResult;

    // Get a page from the pool.
    page = await getPage();
    browserUsageCount++;

    // Set up request interception to block external HTTP/HTTPS requests
    await setupRequestInterception(page, {
      header,
      footer,
      footerWithoutFirstPageComponents,
    });

    // Emulate screen media type for styling.
    await page.emulateMedia({ media: "screen" });

    // Calculate dynamic margins based on header and footer heights
    const dynamicMargin = await calculateDynamicMargins(page, header, footer);

    // Set the page content.
    await page.setContent(html, { waitUntil: "domcontentloaded" });

    // ensure fonts are loaded
    await page.evaluateHandle("document.fonts.ready");

    const defaultMargin = {
      top: dynamicMargin.top,
      bottom: dynamicMargin.bottom,
    };

    // Define PDF options for last page (with all components)
    const pdfOptionsWithAllComponents = getPdfOptions(
      pdfFormat,
      header,
      footer,
      margin ? margin : defaultMargin
    );

    // Generate PDF with all components (last page)
    const lastPagePdfBuffer = await page.pdf(pdfOptionsWithAllComponents);

    // Check if this is a single page document by generating without first-page-only components and comparing sizes
    const pdfOptionsWithoutFirstPageComponents = getPdfOptions(
      pdfFormat,
      header,
      footerWithoutFirstPageComponents || footer,
      margin ? margin : defaultMargin
    );

    const allPagesPdfBuffer = await page.pdf(
      pdfOptionsWithoutFirstPageComponents
    );

    // If it's a single page, return the single page PDF (with all components)
    if (
      Math.abs(lastPagePdfBuffer.length - allPagesPdfBuffer.length) <
      pdfConfig.SINGLE_PAGE_THRESHOLD
    ) {
      return Buffer.from(lastPagePdfBuffer);
    }

    // For multi-page documents, combine all pages (without first-page-only components) + last page (with all components)
    const { PDFDocument } = await import("pdf-lib");

    const lastPdf = await PDFDocument.load(lastPagePdfBuffer);
    const allPagesPdf = await PDFDocument.load(allPagesPdfBuffer);

    const finalPdf = await PDFDocument.create();

    // Add all pages without first-page-only components
    const totalPages = allPagesPdf.getPageCount();
    if (totalPages > 1) {
      const allPageIndices = Array.from(
        { length: totalPages - 1 },
        (_, i) => i
      );
      const allPages = await finalPdf.copyPages(allPagesPdf, allPageIndices);
      allPages.forEach((page) => finalPdf.addPage(page));
    }

    // Add last page with all components
    const [lastPage] = await finalPdf.copyPages(lastPdf, [totalPages - 1]);
    finalPdf.addPage(lastPage);

    const finalPdfBytes = await finalPdf.save();
    return Buffer.from(finalPdfBytes);
  } catch (error) {
    console.error(
      `Failed to generate PDF: ${error instanceof Error ? error.message : "Unknown error"}`
    );
    throw new Error(
      `Failed to generate PDF: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  } finally {
    if (page) {
      await releasePage(page);
    }
  }
};
