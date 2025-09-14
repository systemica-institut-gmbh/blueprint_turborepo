import { chromium, type Browser, type Page } from "playwright-chromium";
import crypto from "crypto";
import type {
  RenderPdfProcessorParams,
  RenderPdfResult,
} from "../../interfaces/pdf";
import { getConfig } from "../../config/pdf";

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
 * Generates a SHA‑256 hash based on the template and pdfFormat.
 */
function generateCacheKey(template: any, pdfFormat: string): string {
  const data = JSON.stringify({ template, pdfFormat });
  return crypto.createHash("sha256").update(data).digest("hex");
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

    const { htmlContent: html, footer } = renderResult;

    // Get a page from the pool.
    page = await getPage();
    browserUsageCount++;

    // Emulate screen media type for styling.
    await page.emulateMedia({ media: "screen" });

    // Set the page content.
    await page.setContent(html, { waitUntil: "domcontentloaded" });

    // ensure fonts are loaded
    await page.evaluateHandle("document.fonts.ready");
    const defaultMargin = {
      top: "100px",
      bottom: pdfFormat === "landscape" ? "200px" : "100px",
    };
    // Define PDF options.
    const pdfOptions: Parameters<Page["pdf"]>[0] = {
      format: "A4",
      landscape: pdfFormat === "landscape",
      displayHeaderFooter: true,
      footerTemplate: footer || "<div></div>",
      headerTemplate: "<div></div>",
      margin: margin ? margin : defaultMargin,
    };

    // Generate the PDF.
    const pdfBuffer = await page.pdf(pdfOptions);
    return Buffer.from(pdfBuffer);
  } catch (error) {
    console.error(
      `Failed to generate PDF: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
    throw new Error(
      `Failed to generate PDF: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  } finally {
    if (page) {
      await releasePage(page);
    }
  }
};
