import type { Page } from "playwright-chromium";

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
        const error = new Error(`PDF generation failed: External resources are not allowed`);
        error.name = 'RequestInterceptionError';
        throw error;
      }
    }
  }

  // Set up request interception using Playwright's route method
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    
    // Allow file:// and data: URLs
    if (url.startsWith('file://') || url.startsWith('data:')) {
      await route.continue();
      return;
    }
    
    // Block HTTP/HTTPS requests
    if (url.startsWith('http://') || url.startsWith('https://')) {
      const error = new Error(`PDF generation failed: External resources are not allowed`);
      error.name = 'RequestInterceptionError';
      await route.abort();
      throw error;
    }
    
    // Allow other protocols (about:, chrome:, etc.)
    await route.continue();
  });
}
