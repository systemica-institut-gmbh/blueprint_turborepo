import { describe, expect, it } from "bun:test";
import { renderPdfTemplate } from "../renderPdfTemplate";
import {
  formDataInvoice,
  formDataStandard,
  formDataCreditNote,
  formDataPaymentReminder,
} from "./mocks/testData.mock";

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
      expect(result.headerLogo).toContain("pdf-logo");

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

      expect(result.headerLogo).not.toContain("pdf-logo");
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

  describe("Standard Template", () => {
    it("should render all standard template fields correctly", async () => {
      const result = await renderPdfTemplate({
        template: formDataStandard,
        pdfFormat: "portrait",
      });

      // Check HTML content structure
      expect(result.htmlContent).toContain("<!doctype html>");
      expect(result.htmlContent).toContain("<html");
      expect(result.htmlContent).toContain("<head>");
      expect(result.htmlContent).toContain("<body>");

      // Check main content
      expect(result.htmlContent).toContain(
        '<h1 class="content-header">This is content heading</h1>'
      );
      expect(result.htmlContent).toContain(
        '<p class="content-body">This is content body</p>'
      );

      // Check header content
      expect(result.headerLogo).toContain("pdf-logo");
      expect(result.htmlContent).toContain("Tech Solutions");

      // Check footer content
      expect(result.footer).toContain("pdf-footer");

      // Check document info
      expect(result.htmlContent).toContain("document-info");
      expect(result.htmlContent).toContain("Document doc1234");
      expect(result.htmlContent).toContain("DocumentDetails1");
      expect(result.htmlContent).toContain("Detail 1 Value");
      expect(result.htmlContent).toContain("DocumentDetails2");
      expect(result.htmlContent).toContain("Detail 2 Value");
    });

    it("should not render logo when logoUrl is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataStandard,
          contentVariables: {
            ...formDataStandard.contentVariables,
            logoUrl: undefined,
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.headerLogo).not.toContain("pdf-logo");
    });

    it("should not render buyer details if not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataStandard,
          contentVariables: {
            ...formDataStandard.contentVariables,
            buyerDetails: undefined,
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).not.toContain("buyer-details");
    });

    it("should not render document info when documentType is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataStandard,
          contentVariables: {
            ...formDataStandard.contentVariables,
            documentType: "",
            documentReferenceNumber: "",
            headerDetails: undefined as any,
          },
        },
        pdfFormat: "portrait",
      });
      expect(result.htmlContent).not.toContain("document-info");
    });

    it("should not render document info when documentReferenceNumber is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataStandard,
          contentVariables: {
            ...formDataStandard.contentVariables,
            documentReferenceNumber: "",
          },
        },
        pdfFormat: "portrait",
      });
      expect(result.htmlContent).not.toContain("Document doc1234");
    });

    it("should not render header details when headerDetails is empty", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataStandard,
          contentVariables: {
            ...formDataStandard.contentVariables,
            headerDetails: [],
          },
        },
        pdfFormat: "portrait",
      });
      expect(result.htmlContent).not.toContain("DocumentDetails1");
      expect(result.htmlContent).not.toContain("Detail 1 Value");
    });

    it("should render QR code when invoiceQrCode is present", async () => {
      const result = await renderPdfTemplate({
        template: formDataStandard,
        pdfFormat: "portrait",
      });

      expect(result.footer).toContain("qr-container");
      expect(result.footer).toContain("data:image/png;base64");
    });

    it("should not render QR code when invoiceQrCode is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataStandard,
          contentVariables: {
            ...formDataStandard.contentVariables,
            sellerDetails: {
              ...formDataStandard.contentVariables.sellerDetails,
              invoiceQrCode: undefined,
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.footer).not.toContain("qr-container");
    });

    it("should render partial header details when some are missing", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataStandard,
          contentVariables: {
            ...formDataStandard.contentVariables,
            headerDetails: [
              { label: "ValidDetail", value: "Valid Value" },
              { label: "", value: "Empty Label" }, // Should be skipped
              { label: "ValidDetail2", value: "" }, // Should be skipped
              { label: "AnotherValid", value: "Another Value" },
            ],
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).toContain("ValidDetail");
      expect(result.htmlContent).toContain("Valid Value");
      expect(result.htmlContent).toContain("AnotherValid");
      expect(result.htmlContent).toContain("Another Value");
      expect(result.htmlContent).not.toContain("ValidDetail2");
      expect(result.htmlContent).not.toContain("Empty Label");
    });
  });

  describe("Credit Note Template", () => {
    it("should render all credit note template fields correctly", async () => {
      const result = await renderPdfTemplate({
        template: formDataCreditNote,
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).toBeString();

      // Check HTML content structure
      expect(result.htmlContent).toContain("<!doctype html>");
      expect(result.htmlContent).toContain("<html");
      expect(result.htmlContent).toContain("<head>");
      expect(result.htmlContent).toContain("<body>");

      // Logo
      expect(result.headerLogo).toContain("pdf-logo");

      // Buyer Details
      expect(result.htmlContent).toContain("buyer-details");

      // Shipping Address
      expect(result.htmlContent).toContain("shipping-address");

      // Credit note specific details
      expect(result.htmlContent).toContain("RECHNUNGSKORREKTUR");
      expect(result.htmlContent).toContain("INV-2025-001");
      expect(result.htmlContent).toContain("Rechnungsnummer");
      expect(result.htmlContent).toContain("CN-2025-001");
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

      // Credit note line items
      expect(result.htmlContent).toContain("Premium Software License");
      expect(result.htmlContent).toContain("1");
      expect(result.htmlContent).toContain("999.00");
      expect(result.htmlContent).toContain("19%");
      expect(result.htmlContent).toContain("999.00");

      // Credit note total
      expect(result.htmlContent).toContain("1198.50 €");

      // Footer
      expect(result.footer).toContain("pdf-footer");
    });

    it("should not render logo when logoUrl is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            logoUrl: undefined,
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.headerLogo).not.toContain("pdf-logo");
    });

    it("should not render buyer details if not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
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
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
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
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            creditNoteDetails: {
              ...formDataCreditNote.contentVariables.creditNoteDetails,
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
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            creditNoteDetails: {
              ...formDataCreditNote.contentVariables.creditNoteDetails,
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
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            creditNoteDetails: {
              ...formDataCreditNote.contentVariables.creditNoteDetails,
              contact: undefined,
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).not.toContain("Bei Fragen");
    });

    it("should render credit note payment details when paymentMethod is creditNote", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            sellerDetails: {
              ...formDataCreditNote.contentVariables.sellerDetails,
              paymentMethod: "creditNote",
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.footer).toContain("pdf-footer");
      expect(result.footer).toContain("credit-note-payment-details");
    });

    it("should render QR code when invoiceQrCode is present", async () => {
      const result = await renderPdfTemplate({
        template: formDataCreditNote,
        pdfFormat: "portrait",
      });

      expect(result.footer).toContain("qr-container");
      expect(result.footer).toContain("data:image/png;base64");
    });

    it("should not render QR code when invoiceQrCode is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            sellerDetails: {
              ...formDataCreditNote.contentVariables.sellerDetails,
              invoiceQrCode: undefined,
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.footer).not.toContain("qr-container");
    });
  });

  describe("Payment Reminder Template", () => {
    it("should render all payment reminder template fields correctly", async () => {
      const result = await renderPdfTemplate({
        template: formDataPaymentReminder,
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).toBeString();

      // Check HTML content structure
      expect(result.htmlContent).toContain("<!doctype html>");
      expect(result.htmlContent).toContain("<html");
      expect(result.htmlContent).toContain("<head>");
      expect(result.htmlContent).toContain("<body>");

      // Logo
      expect(result.headerLogo).toContain("pdf-logo");

      // Buyer Details
      expect(result.htmlContent).toContain("buyer-details");

      // Payment reminder specific content
      expect(result.htmlContent).toContain("ZAHLUNGSERINNERUNG");
      expect(result.htmlContent).toContain("INV-2025-001");
      expect(result.htmlContent).toContain("Mahnungsdatum");
      expect(result.htmlContent).toContain("Rechnungsdatum");
      expect(result.htmlContent).toContain("Bei Fragen");

      // Payment reminder content
      expect(result.htmlContent).toContain("Zahlungserinnerung zu Rechnung");
      expect(result.htmlContent).toContain("INV-2025-001");

      // Bank details
      expect(result.htmlContent).toContain("Bank");
      expect(result.htmlContent).toContain("Deutsche Bank");
      expect(result.htmlContent).toContain("IBAN");
      expect(result.htmlContent).toContain("DE89370400440532013000");
      expect(result.htmlContent).toContain("BIC");
      expect(result.htmlContent).toContain("DEUTDEBBXXX");

      // Footer
      expect(result.footer).toContain("pdf-footer");
    });

    it("should not render logo when logoUrl is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataPaymentReminder,
          contentVariables: {
            ...formDataPaymentReminder.contentVariables,
            logoUrl: undefined,
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.headerLogo).not.toContain("pdf-logo");
    });

    it("should not render buyer details if not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataPaymentReminder,
          contentVariables: {
            ...formDataPaymentReminder.contentVariables,
            buyerDetails: undefined,
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).not.toContain("buyer-details");
    });

    it("should not render Bei Fragen when contact is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataPaymentReminder,
          contentVariables: {
            ...formDataPaymentReminder.contentVariables,
            paymentReminderDetails: {
              ...formDataPaymentReminder.contentVariables
                .paymentReminderDetails,
              contact: undefined,
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).not.toContain("Bei Fragen");
    });

    it("should render payment reminder cost when addPaymentReminderCost is true", async () => {
      const result = await renderPdfTemplate({
        template: formDataPaymentReminder,
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).toContain(
        "payment-reminder-additional-cost-text"
      );
      expect(result.htmlContent).toContain("Mahnung PR-2025-001");
    });

    it("should not render payment reminder cost when addPaymentReminderCost is false", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataPaymentReminder,
          contentVariables: {
            ...formDataPaymentReminder.contentVariables,
            paymentReminderDetails: {
              ...formDataPaymentReminder.contentVariables
                .paymentReminderDetails,
              addPaymentReminderCost: false,
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).not.toContain(
        "payment-reminder-additional-cost-text"
      );
      expect(result.htmlContent).not.toContain("Mahnung PR-2025-001");
    });

    it("should render QR codes when present", async () => {
      const result = await renderPdfTemplate({
        template: formDataPaymentReminder,
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).toContain("data:image/png;base64");
      expect(result.htmlContent).toContain("invoice-qr-code-payment-reminder");
      expect(result.htmlContent).toContain("payment-reminder-qr-code");
    });

    it("should not render QR codes when not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataPaymentReminder,
          contentVariables: {
            ...formDataPaymentReminder.contentVariables,
            sellerDetails: {
              ...formDataPaymentReminder.contentVariables.sellerDetails,
              invoiceQrCode: undefined,
              paymentReminderQrCode: undefined,
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).not.toContain(
        "invoice-qr-code-payment-reminder"
      );
      expect(result.htmlContent).not.toContain("payment-reminder-qr-code");
    });

    it("should render payment reminder QR code only when addPaymentReminderCost is true", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataPaymentReminder,
          contentVariables: {
            ...formDataPaymentReminder.contentVariables,
            paymentReminderDetails: {
              ...formDataPaymentReminder.contentVariables
                .paymentReminderDetails,
              addPaymentReminderCost: false,
            },
          },
        },
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).toContain("invoice-qr-code-payment-reminder");
      expect(result.htmlContent).not.toContain("payment-reminder-qr-code");
    });

    it("should render bank details when present", async () => {
      const result = await renderPdfTemplate({
        template: formDataPaymentReminder,
        pdfFormat: "portrait",
      });

      expect(result.htmlContent).toContain("Bank");
      expect(result.htmlContent).toContain("Deutsche Bank");
      expect(result.htmlContent).toContain("IBAN");
      expect(result.htmlContent).toContain("DE89370400440532013000");
      expect(result.htmlContent).toContain("BIC");
      expect(result.htmlContent).toContain("DEUTDEBBXXX");
    });
  });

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
        {
          contentFileName: "creditNote" as const,
          contentVariables: formDataCreditNote.contentVariables,
        },
        {
          contentFileName: "paymentReminder" as const,
          contentVariables: formDataPaymentReminder.contentVariables,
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
          result.headerLogo === firstResult.headerLogo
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
          contentVariables: formDataCreditNote.contentVariables,
        },
        {
          contentFileName: "standard" as const,
          contentVariables: formDataStandard.contentVariables,
        },
        {
          contentFileName: "paymentReminder" as const,
          contentVariables: formDataPaymentReminder.contentVariables,
        },
      ];

      const promises = templates.map((template) =>
        renderPdfTemplate({ template, pdfFormat: "portrait" })
      );

      const results = await Promise.all(promises);
      // All results should be different (different templates)
      expect(results).toHaveLength(4);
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
      expect(result1.headerLogo).toBe(result2.headerLogo);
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
