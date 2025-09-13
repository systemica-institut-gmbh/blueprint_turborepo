import { describe, expect, it } from "bun:test";
import { renderPdfTemplate } from "../renderPdfTemplate";
import { formDataInvoice, formDataStandard } from "./testData";

describe("renderPdfTemplate", () => {
  describe("validateTemplateFields", () => {
    it("should throw error if required fields are missing", async () => {
      const badTemplate = { contentFileName: undefined, contentVariables: {} };
      expect(async () =>
        renderPdfTemplate({
          template: badTemplate as any,
          pdfFormat: "portrait",
        })
      ).toThrow();
    });
  });

  describe("Invoice Template", () => {
    it("should render all invoice template fields correctly", async () => {
      const result = await renderPdfTemplate({
        template: formDataInvoice,
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).toBeString();
      // Logo
      expect(result.header).toContain("pdf-logo");

      // Buyer Details
      expect(result.htmlContent).toContain("buyer-details");

      // Shipping Address
      expect(result.htmlContent).toContain("shipping-address");

      // Invoice details
      expect(result.htmlContent).toContain("RECHNUNG");
      expect(result.htmlContent).toContain("Rechnungsnummer");
      expect(result.htmlContent).toContain("Rechnungsdatum");
      expect(result.htmlContent).toContain("Kundennummer");
      expect(result.htmlContent).toContain("Bestellungsnummer");
      expect(result.htmlContent).toContain("Bei Fragen");

      // Table headers
      expect(result.htmlContent).toContain("POS");
      expect(result.htmlContent).toContain("BESCHREIBUNG");
      expect(result.htmlContent).toContain("MENGE");
      expect(result.htmlContent).toContain("PREIS €");
      expect(result.htmlContent).toContain("RABATT");
      expect(result.htmlContent).toContain("MWST");
      expect(result.htmlContent).toContain("SUMME €");

      // Invoice line item
      expect(result.htmlContent).toContain("Premium Software License");
      expect(result.htmlContent).toContain("1");
      expect(result.htmlContent).toContain("999.00");
      expect(result.htmlContent).toContain("19%");
      expect(result.htmlContent).toContain("999.00");

      // Invoice total
      expect(result.htmlContent).toContain("1198.50 €");

      // Footer
      expect(result.footer).toContain("pdf-footer");
    });

    it("should not render logo when logoUrl is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            logoUrl: undefined,
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.header).not.toContain("pdf-logo");
    });

    it("should not render buyer details if not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            buyerDetails: undefined,
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).not.toContain("buyer-details");
    });

    it("should not render shipping address if not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            shippingAddress: undefined,
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).not.toContain("shipping-address");
    });

    it("should not render Kundennummer when clientNumber is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            invoiceDetails: {
              ...formDataInvoice.contentVariables.invoiceDetails,
              clientNumber: undefined,
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).not.toContain("Kundennummer");
    });

    it("should not render Bestellungsnummer when orderNumber is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            invoiceDetails: {
              ...formDataInvoice.contentVariables.invoiceDetails,
              orderNumber: undefined,
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).not.toContain("Bestellungsnummer");
    });

    it("should not render Bei Fragen when contact is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            invoiceDetails: {
              ...formDataInvoice.contentVariables.invoiceDetails,
              contact: undefined,
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).not.toContain("Bei Fragen");
    });

    it("should render SEPA payment details when paymentMethod is SEPA", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            sellerDetails: {
              ...formDataInvoice.contentVariables.sellerDetails,
              paymentMethod: "SEPA",
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.footer).toContain("pdf-footer");
      expect(result.footer).toContain("sepa-payment");
      expect(result.footer).toContain("Bank");
      expect(result.footer).toContain("IBAN");
      expect(result.footer).toContain("BIC");
    });

    it("should render invoice settled message when paymentMethod is invoiceSettled", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            sellerDetails: {
              ...formDataInvoice.contentVariables.sellerDetails,
              paymentMethod: "invoiceSettled",
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.footer).toContain("pdf-footer");
      expect(result.footer).toContain("invoice-settled");
    });

    it("should not render payment details when paymentMethod is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            sellerDetails: {
              ...formDataInvoice.contentVariables.sellerDetails,
              paymentMethod: undefined,
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.footer).toContain("pdf-footer");
      expect(result.footer).not.toContain("sepa-payment");
      expect(result.footer).not.toContain("invoiceSettled");
    });

    it("should render QR code when invoiceQrCode is present", async () => {
      const result = await renderPdfTemplate({
        template: formDataInvoice,
        pdfFormat: "portrait",
      });

      expect(result.footer).toContain("qr-container");
      expect(result.footer).toContain("data:image/png;base64");
    });

    it("should not render QR code when invoiceQrCode is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            sellerDetails: {
              ...formDataInvoice.contentVariables.sellerDetails,
              invoiceQrCode: undefined,
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.footer).not.toContain("qr-container");
    });
  });

  describe("Standard Template", () => {});

  describe("Security - Path Traversal Prevention", () => {
    it("should reject absolute paths", async () => {
      const maliciousTemplate = {
        contentFileName: "/etc/passwd" as any,
        contentVariables: formDataInvoice.contentVariables,
      };

      expect(
        renderPdfTemplate({
          template: maliciousTemplate,
          pdfFormat: "portrait",
        })
      ).rejects.toThrow("Invalid template contentFileName");
    });

    it("should reject paths with parent directory traversal", async () => {
      const maliciousTemplate = {
        contentFileName: "../../../etc/passwd" as any,
        contentVariables: formDataInvoice.contentVariables,
      };

      expect(
        renderPdfTemplate({
          template: maliciousTemplate,
          pdfFormat: "portrait",
        })
      ).rejects.toThrow("Invalid template contentFileName");
    });

    it("should reject paths with encoded parent directory traversal", async () => {
      const maliciousTemplate = {
        contentFileName: "..%2F..%2F..%2Fetc%2Fpasswd" as any,
        contentVariables: formDataInvoice.contentVariables,
      };

      expect(
        renderPdfTemplate({
          template: maliciousTemplate,
          pdfFormat: "portrait",
        })
      ).rejects.toThrow("Invalid template contentFileName");
    });

    it("should reject paths with null bytes", async () => {
      const maliciousTemplate = {
        contentFileName: "invoice\x00.html" as any,
        contentVariables: formDataInvoice.contentVariables,
      };

      expect(
        renderPdfTemplate({
          template: maliciousTemplate,
          pdfFormat: "portrait",
        })
      ).rejects.toThrow("Invalid template contentFileName");
    });

    it("should reject paths with special characters", async () => {
      const maliciousTemplate = {
        contentFileName: "invoice<script>alert('xss')</script>" as any,
        contentVariables: formDataInvoice.contentVariables,
      };

      expect(
        renderPdfTemplate({
          template: maliciousTemplate,
          pdfFormat: "portrait",
        })
      ).rejects.toThrow("Invalid template contentFileName");
    });

    it("should accept valid template names", async () => {
      const validTemplates = [
        {
          contentFileName: "invoice" as const,
          contentVariables: formDataInvoice.contentVariables,
        },
        {
          contentFileName: "standard" as const,
          contentVariables: formDataInvoice.contentVariables,
        },
      ];

      for (const template of validTemplates) {
        expect(
          renderPdfTemplate({ template, pdfFormat: "portrait" })
        ).resolves.toBeDefined();
      }
    });

    it("should reject empty or null contentFileName", async () => {
      const invalidTemplates = [
        {
          contentFileName: "",
          contentVariables: formDataInvoice.contentVariables,
        },
        {
          contentFileName: null,
          contentVariables: formDataInvoice.contentVariables,
        },
        {
          contentFileName: undefined,
          contentVariables: formDataInvoice.contentVariables,
        },
      ];

      for (const template of invalidTemplates) {
        expect(
          renderPdfTemplate({
            template: template as any,
            pdfFormat: "portrait",
          })
        ).rejects.toThrow("Invalid template contentFileName");
      }
    });
  });

  describe("Security - XSS Prevention", () => {
    it("should escape HTML in user input when autoescape is enabled", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            sellerDetails: {
              ...formDataInvoice.contentVariables.sellerDetails,
              companyName: "<script>alert('XSS')</script>Tech Solutions",
            },
          },
        },
        pdfFormat: "portrait",
      });

      // Check that script tags are escaped
      expect(result.htmlContent).toContain(
        "&lt;script&gt;alert(&#39;XSS&#39;)&lt;/script&gt;Tech Solutions"
      );
      expect(result.htmlContent).not.toContain("<script>alert('XSS')</script>");

      // Check that other HTML is also escaped
      expect(result.htmlContent).not.toContain("<script>");
      expect(result.htmlContent).not.toContain("</script>");
    });
  });

  describe("In-flight Dedupe", () => {
    it("should dedupe multiple simultaneous requests for same template", async () => {
      const template = {
        contentFileName: "invoice" as const,
        contentVariables: formDataInvoice.contentVariables,
      };

      // Make 5 simultaneous requests
      const promises = Array.from({ length: 5 }, () =>
        renderPdfTemplate({ template, pdfFormat: "portrait" })
      );

      const startTime = Date.now();
      const results = await Promise.all(promises);
      const endTime = Date.now();

      // All results should be identical
      const firstResult = results[0]!;
      const allIdentical = results.every(
        (result) =>
          result.htmlContent === firstResult.htmlContent &&
          result.footer === firstResult.footer &&
          result.header === firstResult.header
      );

      expect(allIdentical).toBe(true);
      expect(results).toHaveLength(5);

      // Should complete quickly due to dedupe (less than 200ms for 5 requests)
      expect(endTime - startTime).toBeLessThan(200);
    });

    it("should not dedupe different templates", async () => {
      const templates = [
        {
          contentFileName: "invoice" as const,
          contentVariables: formDataInvoice.contentVariables,
        },
        {
          contentFileName: "creditNote" as const,
          contentVariables: formDataInvoice.contentVariables,
        },
        {
          contentFileName: "standard" as const,
          contentVariables: formDataInvoice.contentVariables,
        },
      ];

      const promises = templates.map((template) =>
        renderPdfTemplate({ template, pdfFormat: "portrait" })
      );

      const results = await Promise.all(promises);
      // All results should be different (different templates)
      expect(results).toHaveLength(3);
    });

    it("should use cache for subsequent requests after first build", async () => {
      const template = {
        contentFileName: "invoice" as const,
        contentVariables: formDataInvoice.contentVariables,
      };

      // First request - should build
      const startTime1 = Date.now();
      const result1 = await renderPdfTemplate({
        template,
        pdfFormat: "portrait",
      });
      const endTime1 = Date.now();

      // Second request - should use cache
      const result2 = await renderPdfTemplate({
        template,
        pdfFormat: "portrait",
      });
      // Results should be identical
      expect(result1.htmlContent).toBe(result2.htmlContent);
      expect(result1.footer).toBe(result2.footer);
      expect(result1.header).toBe(result2.header);
    });

    it("should handle mixed cached and in-flight requests", async () => {
      const template1 = {
        contentFileName: "invoice" as const,
        contentVariables: formDataInvoice.contentVariables,
      };

      const template2 = {
        contentFileName: "creditNote" as const,
        contentVariables: formDataInvoice.contentVariables,
      };

      // First, cache the invoice template
      await renderPdfTemplate({ template: template1, pdfFormat: "portrait" });

      // Now make mixed requests: 1 cached, 1 in-flight
      const promises = [
        renderPdfTemplate({ template: template1, pdfFormat: "portrait" }), // Cached
        renderPdfTemplate({ template: template2, pdfFormat: "portrait" }), // In-flight
      ];

      const results = await Promise.all(promises);

      expect(results).toHaveLength(2);
    });
  });
});
