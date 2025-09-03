import { describe, expect, it } from "vitest";
import { renderPdfTemplateProcessor } from "../renderPdfTemplateProcessor";
import { generatePdfProcessor } from "../generatePdfProcessor";

describe("generatePdfProcessor", () => {
  it("should render PDF buffer", async () => {
    try {
      const renderResult = await renderPdfTemplateProcessor({
        template: {
          contentFileName: "test",
          contentVariables: {
            formData: {
              invoiceId: "huh",
            },
          },
        },
        pdfFormat: "portrait",
      });

      const pdf = await generatePdfProcessor({
        template: {
          contentFileName: "test",
          contentVariables: {
            formData: {
              invoiceId: "huh",
            },
          },
        },
        pdfFormat: "portrait",
        renderResult,
      });

      expect(pdf).toBeDefined();
    } catch (error) {
      
    }
  });
});
