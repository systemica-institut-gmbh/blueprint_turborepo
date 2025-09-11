import type { Page } from "playwright-chromium";

interface DynamicMargin {
  top: string;
  bottom: string;
}

/**
 * Sets up request interception and validates templates for external HTTP/HTTPS requests
 * @param page - The Playwright page instance
 * @param templates - Optional templates to validate (header, footer, etc.)
 * @throws Error if external requests are blocked or external URLs found in templates
 */
export async function setupRequestInterception(
  page: Page,
  templates?: Record<string, string | undefined>
): Promise<void> {
  // Validate templates if provided
  if (templates) {
    for (const [_, template] of Object.entries(templates)) {
      if (template && /https?:\/\//i.test(template)) {
        const error = new Error(
          `PDF generation failed: External resources are not allowed`
        );
        error.name = "RequestInterceptionError";
        throw error;
      }
    }
  }

  // Set up request interception using Playwright's route method
  await page.route("**/*", async (route) => {
    const url = route.request().url();

    // Allow file:// and data: URLs
    if (url.startsWith("file://") || url.startsWith("data:")) {
      await route.continue();
      return;
    }

    // Block HTTP/HTTPS requests
    if (url.startsWith("http://") || url.startsWith("https://")) {
      const error = new Error(
        `PDF generation failed: External resources are not allowed`
      );
      error.name = "RequestInterceptionError";
      await route.abort();
      throw error;
    }

    // Allow other protocols (about:, chrome:, etc.)
    await route.continue();
  });
}

/**
 * Calculates the dynamic margins based on header and footer heights.
 * This function sets up a temporary page to measure the actual rendered heights
 * of header and footer elements.
 *
 * @param page - The Playwright page instance
 * @param header - The header HTML content
 * @param footer - The footer HTML content
 * @returns Promise<DynamicMargin> - Object containing top and bottom margin values
 */
export async function calculateDynamicMargins(
  page: Page,
  header?: string,
  footer?: string
): Promise<DynamicMargin> {
  try {
    // Set up a temporary page to measure header and footer heights
    await page.setContent(`
      <html>
        <body>
          ${header || ""}
          ${footer || ""}
        </body>
      </html>
    `);

    // Calculate heights in parallel for better performance
    const [headerHeight, footerHeight] = await Promise.all([
      page.evaluate(() => {
        const el = document.querySelector("#pdf-logo");
        return el ? Math.ceil(el.getBoundingClientRect().height) : 0;
      }),
      page.evaluate(() => {
        const el = document.querySelector("#pdf-footer");
        return el ? Math.ceil(el.getBoundingClientRect().height) : 0;
      }),
    ]);

    return {
      top: `${headerHeight}px`,
      bottom: `${footerHeight}px`,
    };
  } catch (error) {
    console.warn("Failed to calculate dynamic margins, using defaults:", error);
    return {
      top: "0px",
      bottom: "0px",
    };
  }
}
