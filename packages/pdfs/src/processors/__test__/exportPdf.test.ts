import { describe, it, expect, beforeEach } from "bun:test";
import { mock } from "bun:test";
import { chromium } from "playwright-chromium";
import { exportPdf, __testOnly } from "../exportPdf";
import { formDataInvoice } from "./mocks/testData.mock";
import { getConfig } from "../../configs";

const mockPDFDocument = {
  load: mock(),
  create: mock(),
};

// Mock PDFDocument with getPageCount method
const mockPDFDocInstance = {
  getPageCount: mock(() => 1), // Default to single page
};

// Mock PDFDocument created instance with all necessary methods
const mockCreatedPDFDoc = {
  copyPages: mock(() => Promise.resolve([{ page: 1 }])),
  addPage: mock(),
  save: mock(() => Promise.resolve(new Uint8Array([1, 2, 3]))),
};

mockPDFDocument.load.mockResolvedValue(mockPDFDocInstance);
mockPDFDocument.create.mockResolvedValue(mockCreatedPDFDoc);

// Mock pdf-lib for both static and dynamic imports
const pdfLibMock = {
  PDFDocument: {
    load: mockPDFDocument.load,
    create: mockPDFDocument.create,
  },
};

mock.module("pdf-lib", () => pdfLibMock);

// Mock dynamic import for pdf-lib
const originalImport = (global as any).import;
(global as any).import = mock((moduleName: string) => {
  if (moduleName === "pdf-lib") {
    return Promise.resolve(pdfLibMock);
  }
  return originalImport ? originalImport(moduleName) : Promise.resolve({});
});

// Mock the utils module before importing exportPdf
mock.module("../../utils", () => ({
  setupRequestInterception: mock(() => Promise.resolve()),
  calculateDynamicMargins: mock(() =>
    Promise.resolve({ top: "0px", bottom: "0px" })
  ),
  ensurePageReady: mock(async (page: any) => {
    // Call the actual page methods that the test expects
    await page.waitForLoadState("networkidle", { timeout: 10000 });
    await page.evaluateHandle("document.fonts.ready");
    await page.evaluate(() => Promise.resolve());
  }),
}));

describe("exportPdf", () => {
  let mockPage: any;
  let mockBrowser: any;
  let mockLaunch: any;
  let config: any;

  beforeEach(async () => {
    // Reset browser instance for clean test state
    __testOnly.resetBrowserInstance();

    // Get the actual config
    config = getConfig();

    // Reset mocks before each test
    mockPDFDocument.load.mockReset();
    mockPDFDocument.create.mockReset();
    mockPDFDocInstance.getPageCount.mockReset();
    mockCreatedPDFDoc.copyPages.mockReset();
    mockCreatedPDFDoc.addPage.mockReset();
    mockCreatedPDFDoc.save.mockReset();
    
    // Reset PDFDocument mocks to return the mock instances
    mockPDFDocument.load.mockResolvedValue(mockPDFDocInstance);
    mockPDFDocument.create.mockResolvedValue(mockCreatedPDFDoc);
    mockCreatedPDFDoc.copyPages.mockResolvedValue([{ page: 1 }]);
    mockCreatedPDFDoc.save.mockResolvedValue(new Uint8Array([1, 2, 3]));
    
    // Reset dynamic import mock
    ((global as any).import as any).mockClear();

    // Create fresh mocks for each test
    mockPage = {
      emulateMedia: mock(),
      setContent: mock(),
      addStyleTag: mock(() => Promise.resolve()),
      evaluateHandle: mock(() => Promise.resolve()),
      evaluate: mock(() => Promise.resolve()),
      waitForLoadState: mock(() => Promise.resolve()),
      waitForTimeout: mock(() => Promise.resolve()),
      pdf: mock(() => Promise.resolve(Buffer.from("test"))),
      goto: mock(),
      close: mock(),
    };

    mockBrowser = {
      newPage: mock(() => Promise.resolve(mockPage)),
      close: mock(),
    };

    mockLaunch = mock(() => Promise.resolve(mockBrowser));
    chromium.launch = mockLaunch as any;
  });

  describe("Browser Lifecycle Management Tests", () => {
    it("should launch new browser instance when none exists", async () => {
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      expect(mockLaunch).toHaveBeenCalled();
    });

    it("should reuse existing browser instance when available", async () => {
      const mockPage = {
        emulateMedia: mock(),
        setContent: mock(),
        addStyleTag: mock(() => Promise.resolve()),
        evaluateHandle: mock(() => Promise.resolve()),
        evaluate: mock(() => Promise.resolve()),
        waitForLoadState: mock(() => Promise.resolve()),
        waitForTimeout: mock(() => Promise.resolve()),
        pdf: mock(() => Promise.resolve(Buffer.from("test"))),
        goto: mock(),
        close: mock(),
      };

      const mockBrowser = {
        newPage: mock(() => Promise.resolve(mockPage)),
        close: mock(),
      };

      const mockLaunch = mock(() => Promise.resolve(mockBrowser));
      chromium.launch = mockLaunch as any;

      // First call to create browser instance
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      // Second call should reuse existing browser but create new page since first page is pooled
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test2</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });
      expect(mockLaunch).toHaveBeenCalledTimes(1);
      // Second call should reuse page from pool, so newPage called only once
      expect(mockBrowser.newPage).toHaveBeenCalledTimes(1);
    });

    it("should call browser launch and page creation correctly", async () => {
      const mockPage = {
        emulateMedia: mock(),
        setContent: mock(),
        addStyleTag: mock(() => Promise.resolve()),
        evaluateHandle: mock(() => Promise.resolve()),
        evaluate: mock(() => Promise.resolve()),
        waitForLoadState: mock(() => Promise.resolve()),
        waitForTimeout: mock(() => Promise.resolve()),
        pdf: mock(() => Promise.resolve(Buffer.from("test"))),
        goto: mock(),
        close: mock(),
      };

      const mockBrowser = {
        newPage: mock(() => Promise.resolve(mockPage)),
        close: mock(),
      };

      const mockLaunch = mock(() => Promise.resolve(mockBrowser));
      chromium.launch = mockLaunch as any;

      // First PDF generation
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test1</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      // Second PDF generation
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test2</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      // Verify browser was launched and pages were created
      expect(mockLaunch).toHaveBeenCalledTimes(1);
      expect(mockBrowser.newPage).toHaveBeenCalledTimes(1);
    });

    it("should handle page pooling correctly", async () => {
      const mockPage = {
        emulateMedia: mock(),
        setContent: mock(),
        addStyleTag: mock(() => Promise.resolve()),
        evaluateHandle: mock(() => Promise.resolve()),
        evaluate: mock(() => Promise.resolve()),
        waitForLoadState: mock(() => Promise.resolve()),
        waitForTimeout: mock(() => Promise.resolve()),
        pdf: mock(() => Promise.resolve(Buffer.from("test"))),
        goto: mock(),
        close: mock(),
      };

      const mockBrowser = {
        newPage: mock(() => Promise.resolve(mockPage)),
        close: mock(),
      };

      chromium.launch = mock(() => Promise.resolve(mockBrowser)) as any;

      // First PDF - creates browser and page
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test1</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      // Second PDF - should reuse page from pool
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test2</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      // Verify page was reused (goto called for reset)
      expect(mockPage.goto).toHaveBeenCalled();
      // Browser should not be closed during normal operation
      expect(mockBrowser.close).not.toHaveBeenCalled();
    });

    it("should handle multiple PDF generations with page reuse", async () => {
      const mockPage = {
        emulateMedia: mock(),
        setContent: mock(),
        addStyleTag: mock(() => Promise.resolve()),
        evaluateHandle: mock(() => Promise.resolve()),
        evaluate: mock(() => Promise.resolve()),
        waitForLoadState: mock(() => Promise.resolve()),
        waitForTimeout: mock(() => Promise.resolve()),
        pdf: mock(() => Promise.resolve(Buffer.from("test"))),
        goto: mock(),
        close: mock(),
      };

      const mockBrowser = {
        newPage: mock(() => Promise.resolve(mockPage)),
        close: mock(),
      };

      chromium.launch = mock(() => Promise.resolve(mockBrowser)) as any;

      // First PDF - creates browser and page
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test1</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      // Second PDF - should reuse page from pool
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test2</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      // Verify only one page was created and reused
      expect(mockBrowser.newPage).toHaveBeenCalledTimes(1);
      // Page should be reset between uses
      expect(mockPage.goto).toHaveBeenCalled();
    });
  });

  describe("Core PDF Generation Tests", () => {
    it("should generate PDF with portrait orientation", async () => {
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      expect(mockPage.pdf).toHaveBeenCalledWith(
        expect.objectContaining({
          landscape: false,
          format: config.FORMAT,
          displayHeaderFooter: config.PDF_OPTIONS.displayHeaderFooter,
          footerTemplate: "<div></div>",
          headerTemplate: "<div></div>",
          printBackground: config.PDF_OPTIONS.printBackground,
          preferCSSPageSize: config.PDF_OPTIONS.preferCSSPageSize,
        })
      );
    });

    it("should include header template in PDF", async () => {
      const headerTemplate = "<div class='header'>Invoice Header</div>";

      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test</body></html>",
          headerLogo: headerTemplate,
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      expect(mockPage.pdf).toHaveBeenCalledWith(
        expect.objectContaining({
          headerTemplate: headerTemplate,
          displayHeaderFooter: config.PDF_OPTIONS.displayHeaderFooter,
        })
      );
    });

    it("should include footer template in PDF", async () => {
      const footerTemplate =
        "<div class='footer'>Page <span class='pageNumber'></span> of <span class='totalPages'></span></div>";

      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test</body></html>",
          headerLogo: "",
          footer: footerTemplate,
          footerWithoutFirstPageComponents: "",
        },
      });

      expect(mockPage.pdf).toHaveBeenCalledWith(
        expect.objectContaining({
          footerTemplate: footerTemplate,
          displayHeaderFooter: config.PDF_OPTIONS.displayHeaderFooter,
        })
      );
    });

    it("should set correct PDF format from config", async () => {
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      expect(mockPage.pdf).toHaveBeenCalledWith(
        expect.objectContaining({
          format: config.FORMAT,
          landscape: false,
          printBackground: config.PDF_OPTIONS.printBackground,
          preferCSSPageSize: config.PDF_OPTIONS.preferCSSPageSize,
          displayHeaderFooter: config.PDF_OPTIONS.displayHeaderFooter,
        })
      );
    });

    it("should enable print background by default", async () => {
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      expect(mockPage.pdf).toHaveBeenCalledWith(
        expect.objectContaining({
          printBackground: true,
        })
      );
    });

    it("should prefer CSS page size setting", async () => {
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      expect(mockPage.pdf).toHaveBeenCalledWith(
        expect.objectContaining({
          preferCSSPageSize: true,
        })
      );
    });

    it("should ensure page readiness before PDF generation", async () => {
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      expect(mockPage.waitForLoadState).toHaveBeenCalledWith("networkidle", {
        timeout: 10000,
      });
      expect(mockPage.evaluateHandle).toHaveBeenCalledWith(
        "document.fonts.ready"
      );
      expect(mockPage.evaluate).toHaveBeenCalled();
    });
  });

  describe("Multi-page Document Handling Tests", () => {
    it("should return single page PDF when document is single page", async () => {
      // Mock PDF buffers with similar sizes (within threshold)
      const singlePageBuffer = Buffer.from("single-page-pdf");
      const allPagesBuffer = Buffer.from("all-pages-pdf");

      mockPage.pdf = mock()
        .mockResolvedValueOnce(singlePageBuffer) // First call (with all components)
        .mockResolvedValueOnce(allPagesBuffer); // Second call (without first page components)

      // Mock single page detection
      mockPDFDocInstance.getPageCount.mockReturnValue(1);

      const result = await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Single page content</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      expect(result).toEqual(singlePageBuffer);
      expect(mockPage.pdf).toHaveBeenCalledTimes(1); // Only called once for single page
    });

    it("should combine pages correctly for multi-page documents", async () => {
      // Mock PDF buffers with different sizes (exceeds threshold)
      const lastPageBuffer = Buffer.from("last-page-with-all-components");
      const allPagesBuffer = Buffer.from(
        "all-pages-without-first-page-components"
      );

      mockPage.pdf = mock()
        .mockResolvedValueOnce(lastPageBuffer)
        .mockResolvedValueOnce(allPagesBuffer);

      // Mock pdf-lib for multi-page documents
      const mockLastPdf = { getPageCount: mock(() => 3) };
      const mockAllPagesPdf = { getPageCount: mock(() => 3) };
      const mockFinalPdf = {
        copyPages: mock(),
        addPage: mock(),
        save: mock(() => Promise.resolve(new Uint8Array([1, 2, 3]))),
      };

      // Override the default mock for this test - multi-page document
      mockPDFDocInstance.getPageCount.mockReturnValue(3); // Multi-page document
      
      mockPDFDocument.load
        .mockResolvedValueOnce(mockLastPdf) // First call for last page
        .mockResolvedValueOnce(mockAllPagesPdf); // Second call for all pages
      mockPDFDocument.create.mockResolvedValue(mockFinalPdf);
      mockFinalPdf.copyPages.mockResolvedValue([{ page: 1 }, { page: 2 }]);

      const result = await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Multi page content</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      expect(result).toBeInstanceOf(Buffer);
      expect(mockPage.pdf).toHaveBeenCalledTimes(2); // Called twice for multi-page
    });
  });

  describe("Request Interception and Security Tests", () => {
    it("should throw error when setupRequestInterception blocks HTTP resources", async () => {
      mock.module("../../utils", () => ({
        setupRequestInterception: mock(async (page, templates) => {
          if (templates) {
            for (const [_, template] of Object.entries(templates)) {
              if (template && /https?:\/\//i.test(template as string)) {
                throw new Error(
                  "PDF generation failed: External resources are not allowed"
                );
              }
            }
          }
        }),
        calculateDynamicMargins: mock(() =>
          Promise.resolve({ top: "0px", bottom: "0px" })
        ),
      }));

      await expect(
        exportPdf({
          template: {
            contentFileName: "invoice",
            contentVariables: formDataInvoice.contentVariables,
          },
          pdfFormat: "portrait",
          renderResult: {
            htmlContent: "<html><body>Test</body></html>",
            headerLogo: "<img src='http://external.com/logo.png' />",
            footer: "",
            footerWithoutFirstPageComponents: "",
          },
        })
      ).rejects.toThrow(
        "PDF generation failed: External resources are not allowed"
      );
    });

    it("should throw error when setupRequestInterception blocks HTTPS resources", async () => {
      mock.module("../../utils", () => ({
        setupRequestInterception: mock(async (page, templates) => {
          if (templates) {
            for (const [_, template] of Object.entries(templates)) {
              if (template && /https?:\/\//i.test(template as string)) {
                throw new Error(
                  "PDF generation failed: External resources are not allowed"
                );
              }
            }
          }
        }),
        calculateDynamicMargins: mock(() =>
          Promise.resolve({ top: "0px", bottom: "0px" })
        ),
      }));

      await expect(
        exportPdf({
          template: {
            contentFileName: "invoice",
            contentVariables: formDataInvoice.contentVariables,
          },
          pdfFormat: "portrait",
          renderResult: {
            htmlContent: "<html><body>Test</body></html>",
            headerLogo: "",
            footer:
              "<div><img src='https://secure-external.com/footer-logo.png' /></div>",
            footerWithoutFirstPageComponents: "",
          },
        })
      ).rejects.toThrow(
        "PDF generation failed: External resources are not allowed"
      );
    });

    it("should call setupRequestInterception successfully with data URLs", async () => {
      const dataUrl =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChAI9jU77zgAAAABJRU5ErkJggg==";

      const mockSetupRequestInterception = mock(() => Promise.resolve());

      mock.module("../../utils", () => ({
        setupRequestInterception: mockSetupRequestInterception,
        calculateDynamicMargins: mock(() =>
          Promise.resolve({ top: "0px", bottom: "0px" })
        ),
      }));

      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test</body></html>",
          headerLogo: `<img src='${dataUrl}' alt='Logo' />`,
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      // Verify setupRequestInterception was called with data URL (should not throw error)
      expect(mockSetupRequestInterception).toHaveBeenCalledWith(
        expect.any(Object), // page object
        {
          headerLogo: `<img src='${dataUrl}' alt='Logo' />`,
          footer: "",
          footerWithoutFirstPageComponents: "",
        }
      );
    });

    it("should allow inline resources", async () => {
      const inlineCSS = "<style>body { background-color: #f0f0f0; }</style>";
      const inlineScript = "<script>console.log('inline script');</script>";

      mock.module("../../utils", () => ({
        setupRequestInterception: mock(async (page, templates) => {
          if (templates) {
            for (const [_, template] of Object.entries(templates)) {
              if (template && /https?:\/\//i.test(template as string)) {
                throw new Error(
                  "PDF generation failed: External resources are not allowed"
                );
              }
            }
          }

          // Stub page.route
          page.route = mock(async (_pattern: string, handler: any) => {
            // Simulate that Playwright "sees" only inline/file/data resources
            const mockRoute = {
              request: () => ({ url: () => "file://inline-resource" }),
              continue: mock(() => Promise.resolve()),
              abort: mock(() => Promise.resolve()),
            };
            await handler(mockRoute);
          });
        }),
        calculateDynamicMargins: mock(() =>
          Promise.resolve({ top: "0px", bottom: "0px" })
        ),
      }));

      await expect(
        exportPdf({
          template: {
            contentFileName: "invoice",
            contentVariables: formDataInvoice.contentVariables,
          },
          pdfFormat: "portrait",
          renderResult: {
            htmlContent: `<html><head>${inlineCSS}</head><body>Test${inlineScript}</body></html>`,
            headerLogo: "",
            footer: "",
            footerWithoutFirstPageComponents: "",
          },
        })
      ).resolves.toBeDefined();
    });

    it("should setup request interception before content loading", async () => {
      const mockPage = {
        emulateMedia: mock(() => Promise.resolve()),
        setContent: mock(() => Promise.resolve()),
        addStyleTag: mock(() => Promise.resolve()),
        evaluateHandle: mock(() => Promise.resolve()),
        evaluate: mock(() => Promise.resolve()),
        waitForLoadState: mock(() => Promise.resolve()),
        waitForTimeout: mock(() => Promise.resolve()),
        pdf: mock(() => Promise.resolve(Buffer.from("test"))),
        goto: mock(() => Promise.resolve()),
        close: mock(() => Promise.resolve()),
        route: mock(),
      };

      const mockBrowser = {
        newPage: mock(() => Promise.resolve(mockPage)),
        close: mock(),
      };
      const mockLaunch = mock(() => Promise.resolve(mockBrowser));
      chromium.launch = mockLaunch as any;

      const mockSetupRequestInterception = mock(async (page, templates) => {
        page.route = mock(async (_pattern: string, handler: any) => {
          const mockRoute = {
            request: () => ({ url: () => "file://inline" }),
            continue: mock(() => Promise.resolve()),
            abort: mock(() => Promise.resolve()),
          };
          await handler(mockRoute);
        });
      });

      mock.module("../../utils", () => ({
        setupRequestInterception: mockSetupRequestInterception,
        calculateDynamicMargins: mock(() =>
          Promise.resolve({ top: "0px", bottom: "0px" })
        ),
      }));

      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      // Assert correct arguments
      expect(mockSetupRequestInterception).toHaveBeenCalledWith(mockPage, {
        headerLogo: "",
        footer: "",
        footerWithoutFirstPageComponents: "",
      });

      // Assert order: setupRequestInterception before setContent
      const setupCallIndex = (mockSetupRequestInterception as any).mock
        .invocationCallOrder[0];
      const setContentCallIndex = (mockPage.setContent as any).mock
        .invocationCallOrder[0];

      expect(setupCallIndex).toBeLessThan(setContentCallIndex);
    });

    it("should handle request interception failures", async () => {
      const interceptionError = new Error("Request interception setup failed");
      interceptionError.name = "RequestInterceptionError" as any;

      mock.module("../../utils", () => ({
        setupRequestInterception: mock(async () => {
          throw interceptionError;
        }),
        calculateDynamicMargins: mock(() =>
          Promise.resolve({ top: "0px", bottom: "0px" })
        ),
      }));

      await expect(
        exportPdf({
          template: {
            contentFileName: "invoice",
            contentVariables: formDataInvoice.contentVariables,
          },
          pdfFormat: "portrait",
          renderResult: {
            htmlContent: "<html><body>Test</body></html>",
            headerLogo: "",
            footer: "",
            footerWithoutFirstPageComponents: "",
          },
        })
      ).rejects.toThrow("Request interception setup failed");
    });

    it("should handle request interception failures", async () => {
      const interceptionError = new Error("Request interception setup failed");
      interceptionError.name = "RequestInterceptionError" as any;

      mock.module("../../utils", () => ({
        setupRequestInterception: mock(async () => {
          throw interceptionError;
        }),
        calculateDynamicMargins: mock(() =>
          Promise.resolve({ top: "0px", bottom: "0px" })
        ),
      }));

      await expect(
        exportPdf({
          template: {
            contentFileName: "invoice",
            contentVariables: formDataInvoice.contentVariables,
          },
          pdfFormat: "portrait",
          renderResult: {
            htmlContent: "<html><body>Test</body></html>",
            headerLogo: "",
            footer: "",
            footerWithoutFirstPageComponents: "",
          },
        })
      ).rejects.toThrow("Request interception setup failed");
    });
  });

  describe("Media Emulation and Print Settings Tests", () => {
    it("should emulate print media type", async () => {
      const mockEmulateMedia = mock(() => Promise.resolve());
      const mockPage = {
        emulateMedia: mockEmulateMedia,
        setContent: mock(() => Promise.resolve()),
        addStyleTag: mock(() => Promise.resolve()),
        evaluateHandle: mock(() => Promise.resolve()),
        evaluate: mock(() => Promise.resolve()),
        waitForLoadState: mock(() => Promise.resolve()),
        waitForTimeout: mock(() => Promise.resolve()),
        pdf: mock(() => Promise.resolve(Buffer.from("test pdf"))),
        goto: mock(() => Promise.resolve()),
        close: mock(() => Promise.resolve()),
        route: mock(),
      };

      // Mock browser that returns the page
      const mockBrowser = {
        newPage: mock(() => Promise.resolve(mockPage)),
        close: mock(),
      };

      // Patch playwright-chromium
      mock.module("playwright-chromium", () => ({
        chromium: {
          launch: mock(() => Promise.resolve(mockBrowser)),
        },
      }));

      // Patch utils to avoid interception logic interfering
      mock.module("../../utils", () => ({
        setupRequestInterception: mock(() => Promise.resolve()),
        calculateDynamicMargins: mock(() =>
          Promise.resolve({ top: "0px", bottom: "0px" })
        ),
      }));

      // Run
      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: "<html><body>Test</body></html>",
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      // Assert emulateMedia was called correctly
      expect(mockEmulateMedia).toHaveBeenCalledWith({ media: "print" });
    });

    it("should apply print-specific CSS rules", async () => {
      const mockSetContent = mock(() => Promise.resolve());

      const mockPage = {
        setContent: mockSetContent,
        emulateMedia: mock(() => Promise.resolve()),
        addStyleTag: mock(() => Promise.resolve()),
        evaluateHandle: mock(() => Promise.resolve()),
        evaluate: mock(() => Promise.resolve()),
        waitForLoadState: mock(() => Promise.resolve()),
        waitForTimeout: mock(() => Promise.resolve()),
        pdf: mock(() => Promise.resolve(Buffer.from("test pdf"))),
        goto: mock(() => Promise.resolve()),
        close: mock(() => Promise.resolve()),
        route: mock(),
      };

      const mockBrowser = {
        newPage: mock(() => Promise.resolve(mockPage)),
        close: mock(),
      };

      mock.module("playwright-chromium", () => ({
        chromium: {
          launch: mock(() => Promise.resolve(mockBrowser)),
        },
      }));

      mock.module("../../utils", () => ({
        setupRequestInterception: mock(() => Promise.resolve()),
        calculateDynamicMargins: mock(() =>
          Promise.resolve({ top: "0px", bottom: "0px" })
        ),
      }));

      const testHtml = `
      <html>
        <head>
          <style>
            @media print {
              .no-print { display: none; }
              .print-only { display: block; }
            }
          </style>
        </head>
        <body>
          <div class="no-print">Screen only</div>
          <div class="print-only">Print only</div>
        </body>
      </html>
    `;

      await exportPdf({
        template: {
          contentFileName: "invoice",
          contentVariables: formDataInvoice.contentVariables,
        },
        pdfFormat: "portrait",
        renderResult: {
          htmlContent: testHtml,
          headerLogo: "",
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      });

      // Assertions
      expect(mockSetContent).toHaveBeenCalledWith(
        expect.stringContaining("@media print"),
        expect.anything()
      );
    });

    it("should handle media emulation failures", async () => {
      const emulationError = new Error("Media emulation failed");
      mockPage.emulateMedia = mock(() => Promise.reject(emulationError));
      mockPage.setContent = mock(() => Promise.resolve());

      mock.module("playwright-chromium", () => ({
        chromium: {
          launch: mock(() => Promise.resolve(mockBrowser)),
        },
      }));

      await expect(
        exportPdf({
          template: {
            contentFileName: "invoice",
            contentVariables: formDataInvoice.contentVariables,
          },
          pdfFormat: "portrait",
          renderResult: {
            htmlContent: "<html><body>Test</body></html>",
            headerLogo: "",
            footer: "",
            footerWithoutFirstPageComponents: "",
          },
        })
      ).rejects.toThrow("Media emulation failed");
    });

    it("should maintain consistent print behavior across environments", async () => {
      const mockEmulateMedia = mock();
      const mockPdf = mock(() =>
        Promise.resolve(Buffer.from("consistent pdf"))
      );
      const mockSetUserAgent = mock(() => Promise.resolve());

      mockPage.emulateMedia = mockEmulateMedia;
      mockPage.setContent = mock(() => Promise.resolve());
      mockPage.pdf = mockPdf;
      mockPage.setUserAgent = mockSetUserAgent;

      // Mock different environment scenarios
      const environments = [
        { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
        { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" },
        { userAgent: "Mozilla/5.0 (X11; Linux x86_64)" },
      ];

      mock.module("playwright-chromium", () => ({
        chromium: {
          launch: mock(() => Promise.resolve(mockBrowser)),
        },
      }));

      for (const env of environments) {
        // Reset between runs
        mockEmulateMedia.mockClear();
        mockPdf.mockClear();
        mockSetUserAgent.mockClear();

        await exportPdf({
          template: {
            contentFileName: "invoice",
            contentVariables: formDataInvoice.contentVariables,
          },
          pdfFormat: "portrait",
          renderResult: {
            htmlContent: "<html><body>Test</body></html>",
            headerLogo: "",
            footer: "",
            footerWithoutFirstPageComponents: "",
          },
        });

        expect(mockEmulateMedia).toHaveBeenCalledWith({ media: "print" });
        expect(mockPdf).toHaveBeenCalledWith(
          expect.objectContaining({
            format: "A4",
            printBackground: true,
          })
        );
      }
    });
  });
});
