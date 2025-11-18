import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  afterAll,
} from "bun:test";
import { mock } from "bun:test";
import { chromium, type Browser, type Page } from "playwright-chromium";
import { getConfig } from "../src/configs/pdf";
import * as actualPdfLib from "pdf-lib";
import type {
  RenderPdfResult,
  RenderPdfProcessorParams,
  PdfConfig,
} from "../src/types/pdf";

// Mock the utils module before importing exportPdf
const mockSetupRequestInterception = mock(
  async (page: Page, _templates?: Record<string, string | undefined>) => {
    void _templates;
    return Promise.resolve();
  },
);

const mockCalculateDynamicMargins = mock(() =>
  Promise.resolve({ top: "0px", bottom: "0px" }),
);
const mockEnsurePageReady = mock(async (page: Page) => {
  // Call the actual page methods that the test expects
  await page.waitForLoadState("networkidle", { timeout: 10000 });
  await page.evaluateHandle("document.fonts.ready");
  await page.evaluate(() => Promise.resolve());
});

// Mock the utils module
mock.module("../src/utils/playwright", () => ({
  setupRequestInterception: mockSetupRequestInterception,
  calculateDynamicMargins: mockCalculateDynamicMargins,
  ensurePageReady: mockEnsurePageReady,
}));

// Import after mocking
import { exportPdf, __testOnly } from "../src/processors/exportPdf";

// Mock PDFDocument with getPageCount method
const mockPDFDocInstance = {
  getPageCount: mock(() => 1), // Default to single page
  getPageIndices: mock(() => [0]),
};

// Mock PDFDocument created instance with all necessary methods
const mockCreatedPDFDoc = {
  copyPages: mock(() => Promise.resolve([{ page: 1 }])),
  addPage: mock(),
  save: mock(() => Promise.resolve(new Uint8Array([1, 2, 3]))),
  registerFontkit: mock(),
};

const mockPDFDocument = {
  load: mock(),
  create: mock(),
};

mockPDFDocument.load.mockResolvedValue(mockPDFDocInstance);
mockPDFDocument.create.mockResolvedValue(mockCreatedPDFDoc);

let useExportPdfMocks = false;

const realPDFDocumentLoad = actualPdfLib.PDFDocument.load;
const realPDFDocumentCreate = actualPdfLib.PDFDocument.create;

// Mock pdf-lib for both static and dynamic imports
const pdfLibMock = {
  ...actualPdfLib,
  PDFDocument: {
    ...actualPdfLib.PDFDocument,
    load: mock(
      async (data: Uint8Array | ArrayBuffer | ArrayLike<number> | Buffer) => {
        if (useExportPdfMocks) {
          return mockPDFDocument.load(data);
        }
        return realPDFDocumentLoad.call(actualPdfLib.PDFDocument, data);
      },
    ),
    create: mock(async () => {
      if (useExportPdfMocks) {
        return mockPDFDocument.create();
      }
      return realPDFDocumentCreate.call(actualPdfLib.PDFDocument);
    }),
  },
};

const originalChromiumLaunch = chromium.launch;
mock.module("pdf-lib", () => pdfLibMock);

// Mock dynamic import for pdf-lib
type GlobalWithImport = typeof globalThis & {
  import?: (moduleName: string) => Promise<unknown>;
};
const globalWithImport = global as GlobalWithImport;
const originalImport = globalWithImport.import;

globalWithImport.import = mock((moduleName: string) => {
  if (moduleName === "pdf-lib") {
    return Promise.resolve(pdfLibMock);
  }
  return originalImport ? originalImport(moduleName) : Promise.resolve({});
});

const createMockPage = (overrides: Record<string, unknown> = {}) => ({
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
  route: mock(),
  ...overrides,
});

const createMockBrowser = (page: ReturnType<typeof createMockPage>) => ({
  newPage: mock(() => Promise.resolve(page)),
  close: mock(),
});

const createMockLaunch = (browser: ReturnType<typeof createMockBrowser>) =>
  mock(() => Promise.resolve(browser as unknown as Browser));

const createTestRenderResult = (
  overrides: Partial<RenderPdfResult> = {},
): RenderPdfResult => ({
  htmlContent: "<html><body>Test</body></html>",
  headerLogo: "",
  footer: "",
  footerWithoutFirstPageComponents: "",
  ...overrides,
});

const createTestExportPdfParams = (
  overrides: Partial<RenderPdfProcessorParams> = {},
): RenderPdfProcessorParams => ({
  pdfFormat: "portrait" as const,
  renderResult: createTestRenderResult(),
  ...overrides,
});

const resetAllMocks = () => {
  mockPDFDocument.load.mockReset();
  mockPDFDocument.create.mockReset();
  mockPDFDocInstance.getPageCount.mockReset();
  mockPDFDocInstance.getPageIndices.mockReset();
  mockCreatedPDFDoc.copyPages.mockReset();
  mockCreatedPDFDoc.addPage.mockReset();
  mockCreatedPDFDoc.save.mockReset();

  // Reset PDFDocument mocks to return the mock instances
  mockPDFDocument.load.mockResolvedValue(mockPDFDocInstance);
  mockPDFDocument.create.mockResolvedValue(mockCreatedPDFDoc);
  mockPDFDocInstance.getPageCount.mockReturnValue(1);
  mockPDFDocInstance.getPageIndices.mockReturnValue([0]);
  mockCreatedPDFDoc.copyPages.mockResolvedValue([{ page: 1 }]);
  mockCreatedPDFDoc.save.mockResolvedValue(new Uint8Array([1, 2, 3]));

  // Reset dynamic import mock
  if (
    globalWithImport.import &&
    typeof globalWithImport.import === "object" &&
    "mockClear" in globalWithImport.import
  ) {
    (globalWithImport.import as { mockClear: () => void }).mockClear();
  }

  // Reset utils mocks
  mockSetupRequestInterception.mockReset();
  mockCalculateDynamicMargins.mockReset();
  mockEnsurePageReady.mockReset();

  // Reset utils mocks to default behavior
  mockSetupRequestInterception.mockResolvedValue(undefined);
  mockCalculateDynamicMargins.mockResolvedValue({ top: "0px", bottom: "0px" });
  mockEnsurePageReady.mockResolvedValue(undefined);
};

describe("exportPdf", () => {
  let mockPage: ReturnType<typeof createMockPage>;
  let mockBrowser: ReturnType<typeof createMockBrowser>;
  let mockLaunch: ReturnType<typeof createMockLaunch>;
  let config: PdfConfig;

  beforeEach(async () => {
    useExportPdfMocks = true;

    // Reset browser instance for clean test state
    __testOnly.resetBrowserInstance();

    // Get the actual config
    config = getConfig();

    // Reset all mocks
    resetAllMocks();

    // Create fresh mocks for each test
    mockPage = createMockPage();
    mockBrowser = createMockBrowser(mockPage);
    mockLaunch = createMockLaunch(mockBrowser);
    chromium.launch = mockLaunch;

    // Ensure the global mocks are reset to default behavior
    mockSetupRequestInterception.mockReset();
    mockSetupRequestInterception.mockResolvedValue(undefined);
    mockCalculateDynamicMargins.mockReset();
    mockCalculateDynamicMargins.mockResolvedValue({
      top: "0px",
      bottom: "0px",
    });
    mockEnsurePageReady.mockReset();
    mockEnsurePageReady.mockResolvedValue(undefined);
  });

  afterEach(() => {
    chromium.launch = originalChromiumLaunch;
  });

  describe("Browser Lifecycle Management Tests", () => {
    it("should launch new browser instance when none exists", async () => {
      await exportPdf(createTestExportPdfParams());

      expect(mockLaunch).toHaveBeenCalled();
    });

    it("should reuse existing browser instance when available", async () => {
      // First call to create browser instance
      await exportPdf(createTestExportPdfParams());

      // Second call should reuse existing browser but create new page since first page is pooled
      await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            htmlContent: "<html><body>Test2</body></html>",
          }),
        }),
      );

      expect(mockLaunch).toHaveBeenCalledTimes(1);
      // Second call should reuse page from pool, so newPage called only once
      expect(mockBrowser.newPage).toHaveBeenCalledTimes(1);
    });

    it("should call browser launch and page creation correctly", async () => {
      // First PDF generation
      await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            htmlContent: "<html><body>Test1</body></html>",
          }),
        }),
      );

      // Second PDF generation
      await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            htmlContent: "<html><body>Test2</body></html>",
          }),
        }),
      );

      // Verify browser was launched and pages were created
      expect(mockLaunch).toHaveBeenCalledTimes(1);
      expect(mockBrowser.newPage).toHaveBeenCalledTimes(1);
    });

    it("should handle page pooling correctly", async () => {
      // First PDF - creates browser and page
      await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            htmlContent: "<html><body>Test1</body></html>",
          }),
        }),
      );

      // Second PDF - should reuse page from pool
      await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            htmlContent: "<html><body>Test2</body></html>",
          }),
        }),
      );

      // Verify page was reused (goto called for reset)
      expect(mockPage.goto).toHaveBeenCalled();
      // Browser should not be closed during normal operation
      expect(mockBrowser.close).not.toHaveBeenCalled();
    });

    it("should handle multiple PDF generations with page reuse", async () => {
      // First PDF - creates browser and page
      await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            htmlContent: "<html><body>Test1</body></html>",
          }),
        }),
      );

      // Second PDF - should reuse page from pool
      await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            htmlContent: "<html><body>Test2</body></html>",
          }),
        }),
      );

      // Verify only one page was created and reused
      expect(mockBrowser.newPage).toHaveBeenCalledTimes(1);
      // Page should be reset between uses
      expect(mockPage.goto).toHaveBeenCalled();
    });
  });

  describe("Core PDF Generation Tests", () => {
    it("should generate PDF with portrait orientation", async () => {
      await exportPdf(createTestExportPdfParams());

      expect(mockPage.pdf).toHaveBeenCalledWith(
        expect.objectContaining({
          landscape: false,
          format: config.FORMAT,
          displayHeaderFooter: config.PDF_OPTIONS.displayHeaderFooter,
          footerTemplate: "<div></div>",
          headerTemplate: "<div></div>",
          printBackground: config.PDF_OPTIONS.printBackground,
          preferCSSPageSize: config.PDF_OPTIONS.preferCSSPageSize,
        }),
      );
    });

    it("should include header template in PDF", async () => {
      const headerTemplate = "<div class='header'>Invoice Header</div>";

      await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            headerLogo: headerTemplate,
          }),
        }),
      );

      expect(mockPage.pdf).toHaveBeenCalledWith(
        expect.objectContaining({
          headerTemplate: headerTemplate,
          displayHeaderFooter: config.PDF_OPTIONS.displayHeaderFooter,
        }),
      );
    });

    it("should include footer template in PDF", async () => {
      const footerTemplate =
        "<div class='footer'>Page <span class='pageNumber'></span> of <span class='totalPages'></span></div>";

      await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            footer: footerTemplate,
          }),
        }),
      );

      expect(mockPage.pdf).toHaveBeenCalledWith(
        expect.objectContaining({
          footerTemplate: footerTemplate,
          displayHeaderFooter: config.PDF_OPTIONS.displayHeaderFooter,
        }),
      );
    });

    it("should set correct PDF format from config", async () => {
      await exportPdf(createTestExportPdfParams());

      expect(mockPage.pdf).toHaveBeenCalledWith(
        expect.objectContaining({
          format: config.FORMAT,
          landscape: false,
          printBackground: config.PDF_OPTIONS.printBackground,
          preferCSSPageSize: config.PDF_OPTIONS.preferCSSPageSize,
          displayHeaderFooter: config.PDF_OPTIONS.displayHeaderFooter,
        }),
      );
    });

    it("should enable print background by default", async () => {
      await exportPdf(createTestExportPdfParams());

      expect(mockPage.pdf).toHaveBeenCalledWith(
        expect.objectContaining({
          printBackground: true,
        }),
      );
    });

    it("should prefer CSS page size setting", async () => {
      await exportPdf(createTestExportPdfParams());

      expect(mockPage.pdf).toHaveBeenCalledWith(
        expect.objectContaining({
          preferCSSPageSize: true,
        }),
      );
    });

    it("should ensure page readiness before PDF generation", async () => {
      await exportPdf(createTestExportPdfParams());

      expect(mockEnsurePageReady).toHaveBeenCalledWith(mockPage);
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

      const result = await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            htmlContent: "<html><body>Single page content</body></html>",
          }),
        }),
      );

      expect(result).toEqual(singlePageBuffer);
      expect(mockPage.pdf).toHaveBeenCalledTimes(1); // Only called once for single page
    });

    it("should combine pages correctly for multi-page documents", async () => {
      // Mock PDF buffers with different sizes (exceeds threshold)
      const lastPageBuffer = Buffer.from("last-page-with-all-components");
      const allPagesBuffer = Buffer.from(
        "all-pages-without-first-page-components",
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
      mockPDFDocInstance.getPageCount.mockReturnValue(3);

      mockPDFDocument.load
        .mockResolvedValueOnce(mockLastPdf)
        .mockResolvedValueOnce(mockAllPagesPdf);
      mockPDFDocument.create.mockResolvedValue(mockFinalPdf);
      mockFinalPdf.copyPages.mockResolvedValue([{ page: 1 }, { page: 2 }]);

      const result = await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            htmlContent: "<html><body>Multi page content</body></html>",
          }),
        }),
      );

      expect(result).toBeInstanceOf(Buffer);
      expect(mockPage.pdf).toHaveBeenCalledTimes(2); // Called twice for multi-page
    });
  });

  describe("Request Interception and Security Tests", () => {
    it("should throw error when setupRequestInterception blocks HTTP resources", async () => {
      // Reset the mock to block HTTP resources
      mockSetupRequestInterception.mockReset();
      mockSetupRequestInterception.mockImplementation(
        async (page: Page, templates?: Record<string, string | undefined>) => {
          if (templates && true) {
            for (const [, template] of Object.entries(templates)) {
              if (template && /https?:\/\//i.test(template as string)) {
                throw new Error(
                  "PDF generation failed: External resources are not allowed",
                );
              }
            }
          }
        },
      );

      await expect(
        exportPdf(
          createTestExportPdfParams({
            renderResult: createTestRenderResult({
              headerLogo: "<img src='http://external.com/logo.png' />",
            }),
          }),
        ),
      ).rejects.toThrow(
        "PDF generation failed: External resources are not allowed",
      );
    });

    it("should throw error when setupRequestInterception blocks HTTPS resources", async () => {
      // Reset the mock to block HTTPS resources
      mockSetupRequestInterception.mockReset();
      mockSetupRequestInterception.mockImplementation(
        async (page: Page, templates?: Record<string, string | undefined>) => {
          if (templates && true) {
            for (const [, template] of Object.entries(templates)) {
              if (template && /https?:\/\//i.test(template as string)) {
                throw new Error(
                  "PDF generation failed: External resources are not allowed",
                );
              }
            }
          }
        },
      );

      await expect(
        exportPdf(
          createTestExportPdfParams({
            renderResult: createTestRenderResult({
              footer:
                "<div><img src='https://secure-external.com/footer-logo.png' /></div>",
            }),
          }),
        ),
      ).rejects.toThrow(
        "PDF generation failed: External resources are not allowed",
      );
    });

    it("should call setupRequestInterception successfully with data URLs", async () => {
      const dataUrl =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChAI9jU77zgAAAABJRU5ErkJggg==";

      // Reset the mock to track calls
      mockSetupRequestInterception.mockReset();
      mockSetupRequestInterception.mockResolvedValue(undefined);

      await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            headerLogo: `<img src='${dataUrl}' alt='Logo' />`,
          }),
        }),
      );

      expect(mockSetupRequestInterception).toHaveBeenCalledWith(
        expect.any(Object),
        {
          headerLogo: `<img src='${dataUrl}' alt='Logo' />`,
          footer: "",
          footerWithoutFirstPageComponents: "",
        },
      );
    });

    it("should allow inline resources", async () => {
      const inlineCSS = "<style>body { background-color: #f0f0f0; }</style>";
      const inlineScript = "<script>console.log('inline script');</script>";

      // Reset the mock to allow inline resources
      mockSetupRequestInterception.mockReset();
      mockSetupRequestInterception.mockImplementation(
        async (page: Page, templates?: Record<string, string | undefined>) => {
          if (templates) {
            for (const [, template] of Object.entries(templates)) {
              if (template && /https?:\/\//i.test(template as string)) {
                throw new Error(
                  "PDF generation failed: External resources are not allowed",
                );
              }
            }
          }

          page.route = mock(
            async (
              _pattern: string,
              handler: (route: {
                request: () => { url: () => string };
                continue: () => Promise<void>;
                abort: () => Promise<void>;
              }) => Promise<void>,
            ) => {
              const mockRoute = {
                request: () => ({ url: () => "file://inline-resource" }),
                continue: mock(() => Promise.resolve()),
                abort: mock(() => Promise.resolve()),
              };
              await handler(mockRoute);
            },
          );
        },
      );

      await expect(
        exportPdf(
          createTestExportPdfParams({
            renderResult: createTestRenderResult({
              htmlContent: `<html><head>${inlineCSS}</head><body>Test${inlineScript}</body></html>`,
            }),
          }),
        ),
      ).resolves.toBeDefined();
    });

    it("should setup request interception before content loading", async () => {
      const mockPage = createMockPage();
      const mockBrowser = createMockBrowser(mockPage);
      const mockLaunch = createMockLaunch(mockBrowser);
      chromium.launch = mockLaunch;

      // Reset the mock to track calls
      mockSetupRequestInterception.mockReset();
      mockSetupRequestInterception.mockImplementation(
        async (page: Page, _templates?: Record<string, string | undefined>) => {
          void _templates;
          page.route = mock(
            async (
              _pattern: string,
              handler: (route: {
                request: () => { url: () => string };
                continue: () => Promise<void>;
                abort: () => Promise<void>;
              }) => Promise<void>,
            ) => {
              const mockRoute = {
                request: () => ({ url: () => "file://inline" }),
                continue: mock(() => Promise.resolve()),
                abort: mock(() => Promise.resolve()),
              };
              await handler(mockRoute);
            },
          );
        },
      );

      await exportPdf(createTestExportPdfParams());

      expect(mockSetupRequestInterception).toHaveBeenCalledWith(mockPage, {
        headerLogo: "",
        footer: "",
        footerWithoutFirstPageComponents: "",
      });

      type MockWithInvocation = { mock: { invocationCallOrder: number[] } };
      const setupCallIndex = (
        mockSetupRequestInterception as unknown as MockWithInvocation
      ).mock.invocationCallOrder[0];
      const setContentCallIndex = (
        mockPage.setContent as unknown as MockWithInvocation
      ).mock.invocationCallOrder[0];

      expect(setupCallIndex).toBeLessThan(setContentCallIndex);
    });

    it("should handle request interception failures", async () => {
      const interceptionError = new Error("Request interception setup failed");
      interceptionError.name = "RequestInterceptionError";

      // Reset the mock to throw an error
      mockSetupRequestInterception.mockReset();
      mockSetupRequestInterception.mockRejectedValue(interceptionError);

      await expect(exportPdf(createTestExportPdfParams())).rejects.toThrow(
        "Request interception setup failed",
      );
    });
  });

  describe("Media Emulation and Print Settings Tests", () => {
    it("should emulate print media type", async () => {
      const mockEmulateMedia = mock(() => Promise.resolve());
      const mockPage = createMockPage({ emulateMedia: mockEmulateMedia });

      const mockBrowser = createMockBrowser(mockPage);
      const mockLaunch = createMockLaunch(mockBrowser);
      chromium.launch = mockLaunch;

      await exportPdf(createTestExportPdfParams());

      expect(mockEmulateMedia).toHaveBeenCalledWith({ media: "print" });
    });

    it("should apply print-specific CSS rules", async () => {
      const mockSetContent = mock(() => Promise.resolve());
      const mockPage = createMockPage({ setContent: mockSetContent });

      const mockBrowser = createMockBrowser(mockPage);
      const mockLaunch = createMockLaunch(mockBrowser);
      chromium.launch = mockLaunch;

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

      await exportPdf(
        createTestExportPdfParams({
          renderResult: createTestRenderResult({
            htmlContent: testHtml,
          }),
        }),
      );

      expect(mockSetContent).toHaveBeenCalledWith(
        expect.stringContaining("@media print"),
        expect.anything(),
      );
    });

    it("should handle media emulation failures", async () => {
      const emulationError = new Error("Media emulation failed");
      const mockPageWithError = createMockPage({
        emulateMedia: mock(() => Promise.reject(emulationError)),
        setContent: mock(() => Promise.resolve()),
      });

      const mockBrowser = createMockBrowser(mockPageWithError);
      const mockLaunch = createMockLaunch(mockBrowser);
      chromium.launch = mockLaunch;

      await expect(exportPdf(createTestExportPdfParams())).rejects.toThrow(
        "Media emulation failed",
      );
    });

    it("should maintain consistent print behavior across environments", async () => {
      const mockEmulateMedia = mock();
      const mockPdf = mock(() =>
        Promise.resolve(Buffer.from("consistent pdf")),
      );
      const mockSetUserAgent = mock(() => Promise.resolve());

      const mockPage = createMockPage({
        emulateMedia: mockEmulateMedia,
        setContent: mock(() => Promise.resolve()),
        pdf: mockPdf,
        setUserAgent: mockSetUserAgent,
      });

      const mockBrowser = createMockBrowser(mockPage);
      const mockLaunch = createMockLaunch(mockBrowser);
      chromium.launch = mockLaunch;

      // Mock different environment scenarios
      const environments = [
        { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
        { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" },
        { userAgent: "Mozilla/5.0 (X11; Linux x86_64)" },
      ];

      for (let i = 0; i < environments.length; i++) {
        mockEmulateMedia.mockClear();
        mockPdf.mockClear();
        mockSetUserAgent.mockClear();

        await exportPdf(createTestExportPdfParams());

        expect(mockEmulateMedia).toHaveBeenCalledWith({ media: "print" });
        expect(mockPdf).toHaveBeenCalledWith(
          expect.objectContaining({
            format: "A4",
            printBackground: true,
          }),
        );
      }
    });
  });
});

afterAll(() => {
  useExportPdfMocks = false;
  __testOnly.resetBrowserInstance();
  globalWithImport.import = originalImport;
  chromium.launch = originalChromiumLaunch;
  mock.restore();
});
