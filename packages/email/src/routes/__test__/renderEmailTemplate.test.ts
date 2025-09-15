import { describe, it, expect, vi, beforeEach } from "vitest";
import fs from "fs/promises";
import { renderEmailTemplateProcessor } from "../../processors/renderEmailTemplate";
import type { SmtpTemplate } from "../../interfaces";

// Mock fs
vi.mock("fs/promises");

// Mock config module
vi.mock("../../configs", () => ({
  getConfig: vi.fn(() => ({
    templateFolderPath: "/mock/templates",
    cssVariables: { "--primary-color": "#ea4343" },
    headerData: { logoSrc: "logo.png" },
    footerData: { senderFooterName: "Test Company" },
    closingData: { senderClosingName: "Best regards" },
    htmlToTextOptions: { wordwrap: 120 }
  }))
}));

// Mock Redis to be unavailable
vi.mock("@repo/shared/configs/redis", () => ({
  initRedisClient: () => null
}));

// Mock html-to-text
vi.mock("html-to-text", () => ({
  htmlToText: vi.fn((html: string) => html.replace(/<[^>]*>/g, '').trim())
}));

describe("renderEmailTemplateProcessor", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Mock file reads - simplified to test basic functionality
    vi.mocked(fs.readFile).mockImplementation(async (filePath: any) => {
      const pathStr = String(filePath);
      
      // Base template
      if (pathStr.includes("base.html")) {
        return `<html><head></head><body>{{> logo}}{{{greeting}}}{{{content}}}{{{closing}}}{{> footer}}</body></html>`;
      }
      
      // Component templates  
      if (pathStr.includes("components/header.html")) {
        return `<div class="header">{{logoSrc}}</div>`;
      }
      if (pathStr.includes("components/footer.html")) {
        return `<div class="footer">{{senderFooterName}}</div>`;
      }
      if (pathStr.includes("components/greeting.html")) {
        return `<div class="greeting">Hello {{recipientGreetingName}},</div>`;
      }
      if (pathStr.includes("components/closing.html")) {
        return `<div class="closing">{{senderClosingName}}</div>`;
      }
      
      // Content templates
      if (pathStr.includes("contents/test.html")) {
        return `<div class="content">This is a {{variable}}.</div>`;
      }
      
      // Fallback templates (same content)
      if (pathStr.includes("templates/")) {
        if (pathStr.includes("base.html")) {
          return `<html><head></head><body>{{> logo}}{{{greeting}}}{{{content}}}{{{closing}}}{{> footer}}</body></html>`;
        }
        if (pathStr.includes("header.html")) {
          return `<div class="header">{{logoSrc}}</div>`;
        }
        if (pathStr.includes("footer.html")) {
          return `<div class="footer">{{senderFooterName}}</div>`;
        }
        if (pathStr.includes("greeting.html")) {
          return `<div class="greeting">Hello {{recipientGreetingName}},</div>`;
        }
        if (pathStr.includes("closing.html")) {
          return `<div class="closing">{{senderClosingName}}</div>`;
        }
        if (pathStr.includes("contents")) {
          return `<div class="content"></div>`;
        }
      }
      
      throw new Error("File not found");
    });

    // Mock fs.access - all templates exist except nonExistentTemplate
    vi.mocked(fs.access).mockImplementation(async (filePath: any) => {
      const pathStr = String(filePath);
      if (pathStr.includes("nonExistentTemplate")) {
        throw new Error("File not found");
      }
      return undefined;
    });
  });

  it("should render basic email template structure", async () => {
    const template: SmtpTemplate = {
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
    expect(result.html).toContain('<html>');
    expect(result.html).toContain('<body>');
    expect(result.html).toContain('</body>');
    expect(result.html).toContain('</html>');
  });

  it("should handle branding overrides in config", async () => {
    const template: SmtpTemplate = {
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
    const template: SmtpTemplate = {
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
    expect(result.html).toContain('<html>');
    expect(result.html).toContain('<body>');
  });

  it("should return inline assets array", async () => {
    const template: SmtpTemplate = {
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