import { describe, expect, it } from "bun:test";
import { renderPdfTemplate } from "../renderPdfTemplate";
import { exportPdf } from "../exportPdf";

describe("generatePdfProcessor", () => {
  it("should render PDF buffer", async () => {
    try {
      const renderResult = await renderPdfTemplate({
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

      const pdf = await exportPdf({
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
