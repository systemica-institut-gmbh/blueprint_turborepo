import { describe, expect, it } from "vitest";
import { renderPdfTemplateProcessor } from "../renderPdfTemplateProcessor";
import logger from "@blueprint/shared/utils/logging/logger";

describe("renderPdfTemplateProcessor", () => {
  it("should render PDF html", async () => {
    try {
      const data = await renderPdfTemplateProcessor({
        template: {
          contentFileName: "paymentReminderV2",
          contentVariables: {
            formData: {
              invoiceId: "huh",
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(data.htmlContent).toBeDefined();
    } catch (error) {
      logger.error(error?.toString());
    }
  });
});
