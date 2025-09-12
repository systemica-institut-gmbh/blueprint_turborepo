import { beforeEach, describe, expect, it } from "bun:test";
import {
  clearRenderPdfTemplateCache,
  renderPdfTemplate,
} from "../renderPdfTemplate";
import { formDataInvoice, formDataStandard } from "./testData";

describe("renderPdfTemplate", () => {
  beforeEach(() => {
    clearRenderPdfTemplateCache();
  });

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
      console.log("invoiceSettled", {
        ...formDataInvoice,
        contentVariables: {
          ...formDataInvoice.contentVariables,
          sellerDetails: {
            ...formDataInvoice.contentVariables.sellerDetails,
            paymentMethod: "invoiceSettled",
          },
        },
      });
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

  describe("Standard Template", () => {
  })
});
