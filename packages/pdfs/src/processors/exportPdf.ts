import { chromium, type Browser, type Page } from "playwright-chromium";
import type { RenderPdfProcessorParams, RenderPdfResult } from "../interfaces";
import { getConfig } from "../configs";
import {
  setupRequestInterception,
  calculateDynamicMargins,
  ensurePageReady,
} from "../utils";

const pdfConfig = getConfig();

let browserInstance: Browser | null = null;
let browserLaunchTime = 0;
let browserUsageCount = 0;
const MAX_BROWSER_AGE_MS = pdfConfig.MAX_BROWSER_AGE_MS;
const MAX_BROWSER_USAGE = pdfConfig.MAX_BROWSER_USAGE;
const MAX_PAGE_POOL_SIZE = pdfConfig.MAX_PAGE_POOL_SIZE;

/**
 * Recycles the browser instance if it exceeds age or usage limits.
 * Also cleans up the page pool when recycling.
 */
async function recycleBrowserIfNeeded(): Promise<void> {
  const now = Date.now();
  if (
    browserInstance &&
    (now - browserLaunchTime > MAX_BROWSER_AGE_MS ||
      browserUsageCount >= MAX_BROWSER_USAGE)
  ) {
    console.info("Recycling browser instance due to age/usage limits.");

    // Clean up page pool before closing browser
    await cleanupPagePool();

    await browserInstance.close();
    browserInstance = null;
    browserUsageCount = 0;
  }
}

/**
 * Cleans up all pages in the pool
 */
async function cleanupPagePool(): Promise<void> {
  console.info(`Cleaning up ${pagePool.length} pages from pool`);
  const cleanupPromises = pagePool.map((page) =>
    page
      .close()
      .catch((err) =>
        console.warn(`Failed to close page during cleanup: ${err}`)
      )
  );
  await Promise.allSettled(cleanupPromises);
  pagePool.length = 0; // Clear the array
}

/**
 * Returns a persistent browser instance, recycling if needed.
 */
async function getBrowserInstance(): Promise<Browser> {
  if (!browserInstance) {
    console.info("Launching new persistent Playwright browser instance.");
    browserInstance = await chromium.launch({
      headless: true,
      env: {
        TZ: pdfConfig.TIMEZONE,
      },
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
 * Increments usage count and checks for recycling on every call.
 */
async function getPage(): Promise<Page> {
  // Always check for recycling first, before incrementing count
  await recycleBrowserIfNeeded();

  // Increment usage count AFTER recycling check
  browserUsageCount++;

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
    // If pool is at capacity, close the page instead of pooling
    if (pagePool.length >= MAX_PAGE_POOL_SIZE) {
      console.info(
        `Page pool at capacity (${pagePool.length}), closing page instead of pooling`
      );
      await page.close();
      return;
    }

    // Navigate to a blank page to reset state
    await page.goto("about:blank", { waitUntil: "domcontentloaded" });
    pagePool.push(page);
  } catch (err) {
    console.error(`Failed to reset page; closing it: ${err}`);
    await page.close();
  }
}

/**
 * Applies page margins styling to the page
 *
 * @param page - The Playwright page instance
 * @param defaultMargin - The margin configuration with top and bottom values
 * @returns Promise<void>
 */
async function applyPageMargins(
  page: Page,
  defaultMargin: { top: number; bottom: number }
): Promise<void> {
  await page.addStyleTag({
    content: `
      @page:first {
        margin-top: ${defaultMargin.top}px;
      }
      @page {
        margin-top: ${defaultMargin.top + 25}px;
        margin-bottom: ${defaultMargin.bottom}px;
      }
    `,
  });
}

async function detectPageStructure(pdfBuffer: Buffer): Promise<any> {
  try {
    const { PDFDocument } = await import("pdf-lib");
    const pdfDoc = await PDFDocument.load(pdfBuffer);
    const actualPageCount = pdfDoc.getPageCount();
    return {
      pageCount: actualPageCount,
      isSinglePage: actualPageCount === 1,
    };
  } catch (error) {
    console.warn(
      "Page detection failed, falling back to PDF generation:",
      error
    );
    // Return a default structure when detection fails
    return {
      pageCount: 1,
      isSinglePage: true,
    };
  }
}

/**
 * Creates PDF options with values from constants configuration
 *
 * @param pdfFormat - The PDF format (portrait/landscape)
 * @param headerLogo - The headerLogo template
 * @param footer - The footer template
 * @param margin - The margin configuration
 * @returns PDF options object
 */
function getPdfOptions(
  pdfFormat: string,
  headerLogo?: string,
  footer?: string,
  margin?: any
): Parameters<Page["pdf"]>[0] {
  return {
    format: pdfConfig.FORMAT,
    landscape: pdfFormat === pdfConfig.ORIENTATION.LANDSCAPE,
    displayHeaderFooter: pdfConfig.PDF_OPTIONS.displayHeaderFooter,
    footerTemplate: footer || "<div></div>",
    headerTemplate: headerLogo || "<div></div>",
    // margin: margin || { top: "0px", bottom: "0px" },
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
export const exportPdf = async ({
  template,
  pdfFormat = "portrait",
  renderResult,
  margin,
}: RenderPdfProcessorParams & {
  renderResult: RenderPdfResult;
}): Promise<Buffer | null> => {
  let page: Page | null = null;
  try {
    const {
      htmlContent: html,
      footer,
      headerLogo,
      footerWithoutFirstPageComponents,
    } = renderResult;

    // Get a page from the pool (usage count is incremented inside getPage)
    page = await getPage();

    // Set up request interception to block external HTTP/HTTPS requests
    await setupRequestInterception(page, {
      headerLogo,
      footer,
      footerWithoutFirstPageComponents,
    });

    await page.emulateMedia({ media: "print" });

    // Calculate dynamic margins based on header and footer heights
    const defaultMargin = await calculateDynamicMargins(
      page,
      headerLogo,
      footer
    );

    // Set the page content and ensure it's fully ready
    await page.setContent(html, { waitUntil: "domcontentloaded" });
    await applyPageMargins(page, defaultMargin);
    await ensurePageReady(page);
    // Define PDF options for last page (with all components)
    const pdfOptionsWithAllComponents = getPdfOptions(
      pdfFormat,
      headerLogo,
      footer
    );

    // Generate PDF with all components (last page)
    const lastPagePdfBuffer = await page.pdf(pdfOptionsWithAllComponents);
    const pageStructure = await detectPageStructure(lastPagePdfBuffer);
    if (pageStructure?.isSinglePage) {
      return Buffer.from(lastPagePdfBuffer);
    }

    // Check if this is a single page document by generating without first-page-only components and comparing sizes
    const pdfOptionsWithoutFirstPageComponents = getPdfOptions(
      pdfFormat,
      headerLogo,
      footerWithoutFirstPageComponents || footer
    );

    const allPagesPdfBuffer = await page.pdf(
      pdfOptionsWithoutFirstPageComponents
    );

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

// Test-only exports for internal state management
export const __testOnly = {
  resetBrowserInstance: (): void => {
    if (browserInstance) {
      browserInstance = null;
    }
    browserLaunchTime = 0;
    browserUsageCount = 0;
    pagePool.length = 0;
  },
};
