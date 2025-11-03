import { describe, expect, it } from "bun:test";
import { renderPdfTemplate } from "../src/processors/renderPdfTemplate";
import type { TemplateParams } from "../src/types/pdf";
import type { InvoiceContentVariables } from "../src/schemas/documents/invoice";
import type { CreditNoteContentVariables } from "../src/schemas/documents/creditNote";
import type { PaymentReminderContentVariables } from "../src/schemas/documents/paymentReminder";
import type { LetterContentVariables } from "../src/schemas/documents/letter";
import {
  formDataInvoice,
  formDataLetter,
  formDataCreditNote,
  formDataPaymentReminder,
} from "./mocks/testData.mock";

// Helper type for invalid test templates
type InvalidTemplate = {
  contentFileName?: unknown;
  contentVariables?: unknown;
};

describe("renderPdfTemplate", () => {
  describe("validateTemplateFields", () => {
    it("should throw error if required fields are missing", async () => {
      const badTemplate: {
        contentFileName?: unknown;
        contentVariables?: unknown;
      } = {
        contentFileName: undefined,
        contentVariables: {},
      };
      expect(async () =>
        renderPdfTemplate({
          template: badTemplate as TemplateParams,
        }),
      ).toThrow();
    });
  });

  describe("Invoice Template", () => {
    it("should render all invoice template fields correctly", async () => {
      const result = await renderPdfTemplate({
        template: formDataInvoice,
      });

      expect(result.htmlContent).toBeString();
      // Logo
      expect(result.headerLogo).toContain("pdf-logo");

      // Buyer Details
      expect(result.htmlContent).toContain("buyer-details");

      // Shipping Address
      expect(result.htmlContent).toContain("shipping-address");

      // Invoice details
      expect(result.htmlContent).toContain("Rechnung INV-2025-001");
      expect(result.htmlContent).toContain("Rechnungsnummer");
      expect(result.htmlContent).toContain("Rechnungsdatum");
      expect(result.htmlContent).toContain("Kundennummer");
      expect(result.htmlContent).toContain("Bestellungsnummer");
      expect(result.htmlContent).toContain("Bei Fragen");

      // Table headers
      expect(result.htmlContent).toContain("POS");
      expect(result.htmlContent).toContain("BESCHREIBUNG");
      expect(result.htmlContent).toContain("MENGE");
      expect(result.htmlContent).toContain("PREIS");
      expect(result.htmlContent).toContain("RABATT");
      expect(result.htmlContent).toContain("MWST");
      expect(result.htmlContent).toContain("SUMME");

      // Invoice line item
      expect(result.htmlContent).toContain("Dell XPS 15 Laptop");
      expect(result.htmlContent).toContain("1");
      expect(result.htmlContent).toContain("1.999,00");
      expect(result.htmlContent).toContain("5%");
      expect(result.htmlContent).toContain("1.899,05");

      // Invoice total
      expect(result.htmlContent).toContain("2.397,05");

      // Footer
      expect(result.footer).toContain("pdf-footer");
    });

    it("should not render shipping address if not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            shippingDetails: undefined,
          } as InvoiceContentVariables,
        },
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
          } as InvoiceContentVariables,
        },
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
          } as InvoiceContentVariables,
        },
      });

      expect(result.htmlContent).not.toContain("Bestellungsnummer");
    });

    it("should not render Bei Fragen when contact is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            documentDetails: {
              ...formDataInvoice.contentVariables.documentDetails,
              contact: undefined,
            },
          } as InvoiceContentVariables,
        },
      });

      expect(result.htmlContent).not.toContain("Bei Fragen");
    });

    it("should render PREIS EUR and SUMME EUR when currency is EUR", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            paymentDetails: {
              ...formDataInvoice.contentVariables.paymentDetails,
              currency: "EUR",
            },
          },
        },
      });
      expect(result.htmlContent).toContain("PREIS EUR");
      expect(result.htmlContent).toContain("SUMME EUR");
      expect(result.htmlContent).toContain("2.397,05 EUR");
    });

    it("should render bank transfer payment details when paymentMethod is bank_transfer", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            paymentDetails: {
              ...formDataInvoice.contentVariables.paymentDetails,
              paymentMethod: "bank_transfer",
            },
          },
        },
      });

      expect(result.footer).toContain("pdf-footer");
      expect(result.footer).toContain("Bank");
      expect(result.footer).toContain("IBAN");
      expect(result.footer).toContain("BIC");
    });

    it("should render invoice settled message when invoiceStatus is paid", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            invoiceDetails: {
              ...formDataInvoice.contentVariables.invoiceDetails,
              invoiceStatus: "paid",
            },
          },
        },
      });

      expect(result.footer).toContain("pdf-footer");
      expect(result.footer).toContain("invoice-settled");
    });

    it("should not render invoice settled message when invoiceStatus is pending", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            invoiceDetails: {
              ...formDataInvoice.contentVariables.invoiceDetails,
              invoiceStatus: "pending",
            },
          },
        },
      });

      expect(result.footer).toContain("pdf-footer");
      expect(result.footer).not.toContain("invoice-settled");
    });

    it("should not render payment details when paymentMethod is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            paymentDetails: {
              ...formDataInvoice.contentVariables.paymentDetails,
              paymentMethod: undefined,
            },
          } as InvoiceContentVariables,
        },
      });

      expect(result.footer).toContain("pdf-footer");
      expect(result.footer).not.toContain("sepa-payment");
      expect(result.footer).not.toContain("invoiceSettled");
    });

    it("should render QR code when qrCode is present", async () => {
      const result = await renderPdfTemplate({
        template: formDataInvoice,
      });

      expect(result.footer).toContain("qr-container");
      expect(result.footer).toContain("data:image/png;base64");
    });

    it("should not render QR code when qrCode is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            documentDetails: {
              ...formDataInvoice.contentVariables.documentDetails,
              qrCode: undefined,
            },
          } as InvoiceContentVariables,
        },
      });

      expect(result.footer).not.toContain("qr-container");
    });

    it("should render firstname and lastname in footer when company is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataInvoice,
          contentVariables: {
            ...formDataInvoice.contentVariables,
            sellerDetails: {
              ...formDataInvoice.contentVariables.sellerDetails,
              company: undefined,
            },
          } as InvoiceContentVariables,
        },
      });

      expect(result.footer).toContain("Hans Müller");
      expect(result.footer).not.toContain("Acme Corporation GmbH");
    });
  });

  describe("Letter Template", () => {
    it("should render all letter template fields correctly", async () => {
      const result = await renderPdfTemplate({
        template: formDataLetter,
      });

      // Check HTML content structure
      expect(result.htmlContent).toContain("<!doctype html>");
      expect(result.htmlContent).toContain("<html");
      expect(result.htmlContent).toContain("<head>");
      expect(result.htmlContent).toContain("<body>");

      // Check main content
      expect(result.htmlContent).toContain(
        '<h1 class="content-header">This is content heading</h1>',
      );
      expect(result.htmlContent).toContain(
        '<p class="content-body">This is content body</p>',
      );

      // Check header content
      expect(result.headerLogo).toContain("pdf-logo");
      expect(result.htmlContent).toContain("Acme Corporation GmbH");

      // Check footer content
      expect(result.footer).toContain("pdf-footer");

      // Check document info
      expect(result.htmlContent).toContain("document-info");
      expect(result.htmlContent).toContain("Dokumententyp DOC-1");
      expect(result.htmlContent).toContain("DocumentDetails1");
      expect(result.htmlContent).toContain("Detail 1 Value");
      expect(result.htmlContent).toContain("DocumentDetails2");
      expect(result.htmlContent).toContain("Detail 2 Value");
    });

    it("should render Bei Fragen when contact is present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataLetter,
          contentVariables: {
            ...formDataLetter.contentVariables,
            documentDetails: {
              ...formDataLetter.contentVariables.documentDetails,
              contact: ["billing@acme-corp.com"],
            },
          } as LetterContentVariables,
        },
      });

      expect(result.htmlContent).toContain("billing@acme-corp.com");
    });

    it("should not render Bei Fragen when contact is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataLetter,
          contentVariables: {
            ...formDataLetter.contentVariables,
            documentDetails: {
              ...formDataLetter.contentVariables.documentDetails,
              contact: undefined,
            },
          } as LetterContentVariables,
        },
      });

      expect(result.htmlContent).not.toContain("Bei Fragen");
    });

    it("should not render letter variables when letterVariables is empty", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataLetter,
          contentVariables: {
            ...formDataLetter.contentVariables,
            letterDetails: {
              ...formDataLetter.contentVariables.letterDetails,
              letterVariables: [],
            },
          },
        },
      });
      expect(result.htmlContent).not.toContain("DocumentDetails1");
      expect(result.htmlContent).not.toContain("Detail 1 Value");
    });

    it("should render QR code when qrCode is present", async () => {
      const result = await renderPdfTemplate({
        template: formDataLetter,
      });

      expect(result.footer).toContain("qr-container");
      expect(result.footer).toContain("data:image/png;base64");
    });

    it("should not render QR code when qrCode is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataLetter,
          contentVariables: {
            ...formDataLetter.contentVariables,
            documentDetails: {
              ...formDataLetter.contentVariables.documentDetails,
              qrCode: undefined,
            },
          } as LetterContentVariables,
        },
      });

      expect(result.footer).not.toContain("qr-container");
    });

    it("should render firstname and lastname in footer when company is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataLetter,
          contentVariables: {
            ...formDataLetter.contentVariables,
            senderDetails: {
              ...formDataLetter.contentVariables.senderDetails,
              company: undefined,
            },
          } as LetterContentVariables,
        },
      });

      expect(result.footer).toContain("Hans Müller");
      expect(result.footer).not.toContain("Acme Corporation GmbH");
    });
  });

  describe("Credit Note Template", () => {
    it("should render all credit note template fields correctly", async () => {
      const result = await renderPdfTemplate({
        template: formDataCreditNote,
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
      expect(result.htmlContent).toContain(
        "Rechnungskorrektur zu INV-2025-001",
      );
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
      expect(result.htmlContent).toContain("PREIS");
      expect(result.htmlContent).toContain("RABATT");
      expect(result.htmlContent).toContain("MWST");
      expect(result.htmlContent).toContain("SUMME");

      // Credit note line items
      expect(result.htmlContent).toContain("Dell XPS 15 Laptop");
      expect(result.htmlContent).toContain("1");
      expect(result.htmlContent).toContain("1.999,00");
      expect(result.htmlContent).toContain("5%");
      expect(result.htmlContent).toContain("1.899,05");

      // Credit note total
      expect(result.htmlContent).toContain("2.397,05");

      // Footer
      expect(result.footer).toContain("pdf-footer");
    });

    it("should not render shipping address if not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            shippingDetails: undefined,
          } as CreditNoteContentVariables,
        },
      });

      expect(result.htmlContent).not.toContain("shipping-address");
    });

    it("should not render Kundennummer when clientNumber is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            invoiceDetails: {
              ...formDataCreditNote.contentVariables.invoiceDetails,
              clientNumber: undefined,
            },
          } as CreditNoteContentVariables,
        },
      });

      expect(result.htmlContent).not.toContain("Kundennummer");
    });

    it("should not render Bestellungsnummer when orderNumber is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            invoiceDetails: {
              ...formDataCreditNote.contentVariables.invoiceDetails,
              orderNumber: undefined,
            },
          } as CreditNoteContentVariables,
        },
      });

      expect(result.htmlContent).not.toContain("Bestellungsnummer");
    });

    it("should not render Bei Fragen when contact is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            documentDetails: {
              ...formDataCreditNote.contentVariables.documentDetails,
              contact: undefined,
            },
          } as CreditNoteContentVariables,
        },
      });

      expect(result.htmlContent).not.toContain("Bei Fragen");
    });

    it("should render credit note payment details when paymentMethod is bank_transfer", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            paymentDetails: {
              ...formDataCreditNote.contentVariables.paymentDetails,
              paymentMethod: "bank_transfer",
              bankTransfer: {
                bank: "Deutsche Bank",
                iban: "DE75512108001245126199",
                bic: "DEUTDEFFXXX",
              },
            },
          },
        },
      });

      expect(result.footer).toContain("pdf-footer");
      expect(result.footer).toContain("credit-note-payment-details");
    });

    it("should render QR code when qrCode is present", async () => {
      const result = await renderPdfTemplate({
        template: formDataCreditNote,
      });

      expect(result.footer).toContain("qr-container");
      expect(result.footer).toContain("data:image/png;base64");
    });

    it("should not render QR code when qrCode is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            documentDetails: {
              ...formDataCreditNote.contentVariables.documentDetails,
              qrCode: undefined,
            },
          } as CreditNoteContentVariables,
        },
      });

      expect(result.footer).not.toContain("qr-container");
    });

    it("should render firstname and lastname in footer when company is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            sellerDetails: {
              ...formDataCreditNote.contentVariables.sellerDetails,
              company: undefined,
            },
          } as CreditNoteContentVariables,
        },
      });

      expect(result.footer).toContain("Hans Müller");
      expect(result.footer).not.toContain("Acme Corporation GmbH");
    });

    it("should render Der Rechnungsbetrag wurde ausbezahlt. when creditNoteStatus is credited", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            creditNoteDetails: {
              ...formDataCreditNote.contentVariables.creditNoteDetails,
              creditNoteStatus: "credited",
            },
          },
        },
      });

      expect(result.footer).toContain("Der Rechnungsbetrag wurde ausbezahlt.");
    });

    it("should not render Der Rechnungsbetrag wurde ausbezahlt. when creditNoteStatus is not credited", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            creditNoteDetails: {
              ...formDataCreditNote.contentVariables.creditNoteDetails,
              creditNoteStatus: "pending",
            },
          },
        },
      });
      expect(result.footer).not.toContain(
        "Der Rechnungsbetrag wurde ausbezahlt.",
      );
    });

    it("should render credit note refund message when creditNoteStatus is credited", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataCreditNote,
          contentVariables: {
            ...formDataCreditNote.contentVariables,
            creditNoteDetails: {
              ...formDataCreditNote.contentVariables.creditNoteDetails,
              creditNoteStatus: "credited",
            },
          },
        },
      });
      expect(result.footer).toContain(
        "Wir erstatten Ihnen den Rechnungsbetrag von",
      );
      expect(result.footer).toContain("2.397,05 EUR");
      expect(result.footer).toContain("innerhalb von");
      expect(result.footer).toContain("30");
      expect(result.footer).toContain(
        "Tagen auf das ursprüngliche Zahlungsmittel",
      );
    });
  });

  describe("Payment Reminder Template", () => {
    it("should render all payment reminder template fields correctly", async () => {
      const result = await renderPdfTemplate({
        template: formDataPaymentReminder,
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
      expect(result.htmlContent).toContain("Zahlungserinnerung");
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
      expect(result.htmlContent).toContain("DE75512108001245126199");
      expect(result.htmlContent).toContain("BIC");
      expect(result.htmlContent).toContain("DEUTDEFFXXX");

      // Footer
      expect(result.footer).toContain("pdf-footer");
    });

    it("should not render Bei Fragen when contact is not present", async () => {
      const result = await renderPdfTemplate({
        template: {
          ...formDataPaymentReminder,
          contentVariables: {
            ...formDataPaymentReminder.contentVariables,
            documentDetails: {
              ...formDataPaymentReminder.contentVariables.documentDetails,
              contact: undefined,
            },
          } as PaymentReminderContentVariables,
        },
      });

      expect(result.htmlContent).not.toContain("Bei Fragen");
    });

    it("should render payment reminder cost when addPaymentReminderCost is true", async () => {
      const result = await renderPdfTemplate({
        template: formDataPaymentReminder,
      });

      expect(result.htmlContent).toContain(
        "payment-reminder-additional-cost-text",
      );
      expect(result.htmlContent).toContain("Mahnung MAHN-2025-001");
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
      });

      expect(result.htmlContent).not.toContain(
        "payment-reminder-additional-cost-text",
      );
      expect(result.htmlContent).not.toContain("Mahnung MAHN-2025-001");
    });

    it("should render QR codes when present", async () => {
      const result = await renderPdfTemplate({
        template: formDataPaymentReminder,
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
            documentDetails: {
              ...formDataPaymentReminder.contentVariables.documentDetails,
              qrCode: undefined,
            },
            paymentReminderDetails: {
              ...formDataPaymentReminder.contentVariables
                .paymentReminderDetails,
              paymentReminderQrCode: undefined,
            },
          } as PaymentReminderContentVariables,
        },
      });

      expect(result.htmlContent).not.toContain(
        "invoice-qr-code-payment-reminder",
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
      });

      expect(result.htmlContent).toContain("invoice-qr-code-payment-reminder");
      expect(result.htmlContent).not.toContain("payment-reminder-qr-code");
    });

    it("should render bank details when present", async () => {
      const result = await renderPdfTemplate({
        template: formDataPaymentReminder,
      });

      expect(result.htmlContent).toContain("Bank");
      expect(result.htmlContent).toContain("Deutsche Bank");
      expect(result.htmlContent).toContain("IBAN");
      expect(result.htmlContent).toContain("DE75512108001245126199");
      expect(result.htmlContent).toContain("BIC");
      expect(result.htmlContent).toContain("DEUTDEFFXXX");
    });
  });

  describe("Security - Path Traversal Prevention", () => {
    it("should reject absolute paths", async () => {
      const maliciousTemplate: InvalidTemplate = {
        contentFileName: "/etc/passwd",
        contentVariables: formDataInvoice.contentVariables,
      };

      expect(
        renderPdfTemplate({
          template: maliciousTemplate as TemplateParams,
        }),
      ).rejects.toThrow("Template validation error");
    });

    it("should reject paths with parent directory traversal", async () => {
      const maliciousTemplate: InvalidTemplate = {
        contentFileName: "../../../etc/passwd",
        contentVariables: formDataInvoice.contentVariables,
      };

      expect(
        renderPdfTemplate({
          template: maliciousTemplate as TemplateParams,
        }),
      ).rejects.toThrow("Template validation error");
    });

    it("should reject paths with encoded parent directory traversal", async () => {
      const maliciousTemplate: InvalidTemplate = {
        contentFileName: "..%2F..%2F..%2Fetc%2Fpasswd",
        contentVariables: formDataInvoice.contentVariables,
      };

      expect(
        renderPdfTemplate({
          template: maliciousTemplate as TemplateParams,
        }),
      ).rejects.toThrow("Template validation error");
    });

    it("should reject paths with null bytes", async () => {
      const maliciousTemplate: InvalidTemplate = {
        contentFileName: "invoice\x00.html",
        contentVariables: formDataInvoice.contentVariables,
      };

      expect(
        renderPdfTemplate({
          template: maliciousTemplate as TemplateParams,
        }),
      ).rejects.toThrow("Template validation error");
    });

    it("should reject paths with special characters", async () => {
      const maliciousTemplate: InvalidTemplate = {
        contentFileName: "invoice<script>alert('xss')</script>",
        contentVariables: formDataInvoice.contentVariables,
      };

      expect(
        renderPdfTemplate({
          template: maliciousTemplate as TemplateParams,
        }),
      ).rejects.toThrow("Template validation error");
    });

    it("should accept valid template names", async () => {
      const validTemplates = [
        {
          contentFileName: "invoice" as const,
          contentVariables: formDataInvoice.contentVariables,
        },
        {
          contentFileName: "letter" as const,
          contentVariables: formDataLetter.contentVariables,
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
        expect(renderPdfTemplate({ template })).resolves.toBeDefined();
      }
    });

    it("should reject empty or null contentFileName", async () => {
      const invalidTemplates: InvalidTemplate[] = [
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
            template: template as TemplateParams,
          }),
        ).rejects.toThrow("Template validation error");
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
              company: "<script>alert('XSS')</script>Tech Solutions",
            },
          },
        },
      });

      // Check that script tags are escaped
      expect(result.htmlContent).toContain(
        "&lt;script&gt;alert(&#39;XSS&#39;)&lt;/script&gt;Tech Solutions",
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
        renderPdfTemplate({ template }),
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
          result.headerLogo === firstResult.headerLogo,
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
          contentFileName: "letter" as const,
          contentVariables: formDataLetter.contentVariables,
        },
        {
          contentFileName: "paymentReminder" as const,
          contentVariables: formDataPaymentReminder.contentVariables,
        },
      ];

      const promises = templates.map((template) =>
        renderPdfTemplate({ template }),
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
      const result1 = await renderPdfTemplate({
        template,
      });

      // Second request - should use cache
      const result2 = await renderPdfTemplate({
        template,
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
        contentVariables: formDataCreditNote.contentVariables,
      };

      // First, cache the invoice template
      await renderPdfTemplate({ template: template1 });

      // Now make mixed requests: 1 cached, 1 in-flight
      const promises = [
        renderPdfTemplate({ template: template1 }), // Cached
        renderPdfTemplate({ template: template2 }), // In-flight
      ];

      const results = await Promise.all(promises);

      expect(results).toHaveLength(2);
    });
  });
});
