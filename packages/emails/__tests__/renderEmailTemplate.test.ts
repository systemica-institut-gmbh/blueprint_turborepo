import { describe, it, expect, mock, beforeEach, beforeAll } from 'bun:test';
let renderEmailTemplateProcessor: (tpl: any, opts?: any) => Promise<{ html: string; text: string; inline: any[] }>;
import type { smtpTemplate } from "../src/interfaces/email";

// Mock fs
const mockReadFile = mock(async () => '');
const mockAccess = mock(async () => undefined);

// Mock fs/promises with default export
const mockFsPromises = {
  readFile: mockReadFile,
  access: mockAccess
};

mock.module("fs/promises", () => ({
  __esModule: true,
  default: mockFsPromises,
  ...mockFsPromises,
}));

// Mock config module
const mockGetConfig = mock(() => ({
  templateFolderPath: "/mock/templates",
  cssVariables: { "--primary-color": "#ea4343" },
  headerData: { logoSrc: "logo.png" },
  footerData: { senderFooterName: "Test Company" },
  closingData: { senderClosingName: "Best regards" },
  htmlToTextOptions: { wordwrap: 120 }
}));

mock.module("../src/configs", () => ({
  getConfig: mockGetConfig,
  setCustomBranding: mock(() => {}),
  clearCustomBranding: mock(() => {})
}));

// Mock Redis to be unavailable
const mockRedis = {
  initRedisClient: () => null
};

mock.module("@repo/shared/configs/redis", () => mockRedis);

// Mock html-to-text
const mockHtmlToText = mock((html: string) => html.replace(/<[^>]*>/g, '').trim());

mock.module("html-to-text", () => ({
  htmlToText: mockHtmlToText
}));

describe("renderEmailTemplateProcessor", () => {
  beforeAll(async () => {
    // Import after mocks are registered
    const mod = await import("../src/processors/renderEmailTemplate");
    renderEmailTemplateProcessor = mod.default;
  });

  beforeEach(() => {
    // Reset all mocks
    mockGetConfig.mockClear();
    mockReadFile.mockClear();
    mockAccess.mockClear();
    mockHtmlToText.mockClear();

    // Mock file reads - simplified to test basic functionality
    (mockReadFile as any).mockImplementation(async (filePath: any) => {
      const pathStr = String(filePath);
      const norm = pathStr.replace(/\\/g, '/');
      
      // Base template
      if (norm.includes("base.html")) {
        return `<html><head></head><body>{{> logo}}{{{greeting}}}{{{content}}}{{{closing}}}{{> footer}}</body></html>`;
      }
      
      // Component templates  
      if (norm.includes("components/header.html")) {
        return `<div class="header">{{logoSrc}}</div>`;
      }
      if (norm.includes("components/footer.html")) {
        return `<div class="footer">{{senderFooterName}}</div>`;
      }
      if (norm.includes("components/greeting.html")) {
        return `<div class="greeting">Hello {{recipientGreetingName}},</div>`;
      }
      if (norm.includes("components/closing.html")) {
        return `<div class="closing">{{senderClosingName}}</div>`;
      }
      
      // Content templates
      if (norm.includes("contents/test.html")) {
        return `<div class="content">This is a {{variable}}.</div>`;
      }
      
      // Fallback templates (same content)
      if (norm.includes("templates/")) {
        if (norm.includes("base.html")) {
          return `<html><head></head><body>{{> logo}}{{{greeting}}}{{{content}}}{{{closing}}}{{> footer}}</body></html>`;
        }
        if (norm.includes("header.html")) {
          return `<div class="header">{{logoSrc}}</div>`;
        }
        if (norm.includes("footer.html")) {
          return `<div class="footer">{{senderFooterName}}</div>`;
        }
        if (norm.includes("greeting.html")) {
          return `<div class="greeting">Hello {{recipientGreetingName}},</div>`;
        }
        if (norm.includes("closing.html")) {
          return `<div class="closing">{{senderClosingName}}</div>`;
        }
        if (norm.includes("contents")) {
          return `<div class="content"></div>`;
        }
      }
      
      throw new Error("File not found");
    });

    // Mock fs.access - all templates exist except nonExistentTemplate
    (mockAccess as any).mockImplementation(async (filePath: any) => {
      const pathStr = String(filePath);
      if (pathStr.includes("nonExistentTemplate")) {
        throw new Error("File not found");
      }
      return undefined;
    });
  });

  it("should render basic email template structure", async () => {
    const template: smtpTemplate = {
      contentFileName: "test",
      baseData: { emailSubject: "Test Subject" },
      greetingsData: { recipientGreetingName: "John Doe" },
      contentData: { variable: "test value" },
    };

    const result = await renderEmailTemplateProcessor(template);

    // Test basic structure
    expect(result).toHaveProperty('html');
    expect(result).toHaveProperty('text');
    expect(result).toHaveProperty('inline');
    expect(result.html).toMatch(/<html[\s\S]*>/i);
    expect(result.html).toInclude('<body');
    expect(result.html).toInclude('</body>');
    expect(result.html).toMatch(/<\/html>/i);
  });

  it("should handle branding overrides in config", async () => {
    const template: smtpTemplate = {
      contentFileName: "test",
      baseData: { emailSubject: "Test Subject" },
      greetingsData: { recipientGreetingName: "John Doe" },
      contentData: { variable: "test value" },
    };

    const brandingOverrides = {
      logoSrc: "custom-logo.png",
      senderFooterName: "Custom Footer",
    };

    const result = await renderEmailTemplateProcessor(template, {
      brandingOverrides,
    });

    // Test that function completes without error
    expect(result).toHaveProperty('html');
    expect(result).toHaveProperty('text');
    expect(result).toHaveProperty('inline');
  });

  it("should handle missing template files", async () => {
    const template: smtpTemplate = {
      contentFileName: "nonExistentTemplate",
      baseData: { emailSubject: "Missing File Test" },
      greetingsData: { recipientGreetingName: "Test" },
      contentData: { variable: "test" },
    };

    const result = await renderEmailTemplateProcessor(template);
    
    // Should not throw and return valid structure
    expect(result).toHaveProperty('html');
    expect(result).toHaveProperty('text');
    expect(result).toHaveProperty('inline');
    expect(result.html).toMatch(/<html[\s\S]*>/i);
    expect(result.html).toInclude('<body');
  });

  it("should return inline assets array", async () => {
    const template: smtpTemplate = {
      contentFileName: "test",
      baseData: { emailSubject: "Test Subject" },
      greetingsData: { recipientGreetingName: "John" },
      contentData: { variable: "test" },
    };

    const result = await renderEmailTemplateProcessor(template);
    
    expect(result.inline).toBeDefined();
    expect(Array.isArray(result.inline)).toBe(true);
  });
});