import type { InvoiceContentVariables, TemplateParams } from "../../interfaces";

export const formDataInvoice = {
  contentFileName: "invoice" as const,
  contentVariables: {
    contentFileName: "invoice",
    logoUrl: "data:image/png;base64,iVBORw=",
    sellerDetails: {
      companyName: "Tech Solutions",
      streetAddress: "Beispielweg 45",
      postalCode: "50667",
      city: "Köln",
      phone: "+49 30 1234567",
      country: "Germany",
      vatId: "DE123456789",
      bank: "Deutsche Bank",
      iban: "DE89370400440532013000",
      bic: "DEUTDEBBXXX",
      paymentMethod: "SEPA",
      invoiceQrCode: "data:image/png;base64,iVBORw",
    },
    buyerDetails: {
      companyName: "Musterfirma AG",
      firstName: "Vijay",
      surName: "Ambaliya",
      streetAddress: "India, Gujarat",
      houseNumber: "42A",
      postalCode: "10115",
      city: "Berlin",
      country: "India",
      vatId: "DE123456789",
    },
    shippingAddress: {
      companyName: "Musterfirma AG",
      firstName: "Max",
      surName: "Mustermann",
      streetAddress: "Hauptstrasse",
      houseNumber: "42A",
      postalCode: "10115",
      city: "Berlin",
      country: "India",
    },
    invoiceDetails: {
      invoiceNumber: "INV-2025-001",
      invoiceDate: "2025-09-03",
      dueDays: "14",
      contact: ["+49123456789", "test@gmail.com"],
      clientNumber: "1234567890",
      orderNumber: "1234567890",
    },
    invoiceLineItems: [
      {
        description:
          "Premium Software License - Enterprise Plan (01.01.2025 - 31.12.2025)",
        quantity: "1",
        unitPrice: "999.00",
        discount: "10%",
        vat: "29%",
        lineTotal: "999.00",
      },
      {
        description:
          "Technical Support Package - 24/7 Support (01.01.2025 - 31.12.2025)",
        quantity: "1",
        unitPrice: "199.50",
        discount: "15%",
        vat: "19%",
        lineTotal: "199.50",
      },
    ],
  } as InvoiceContentVariables,
};

export const formDataStandard = {
  contentFileName: "standard",
  contentVariables: {
    contentFileName: "standard",
    contextHead: "This is content heading",
    contextBody: "This is content body",
    logoUrl: "data:image/png;base64,iVBO=",
    sellerDetails: {
      companyName: "Tech Solutions",
      streetAddress: "Beispielweg 45",
      postalCode: "50667",
      city: "Köln",
      phone: "+49 30 1234567",
      vatId: "DE123456789",
      invoiceQrCode: "data:image/png;base64,iVBO=",
    },
    buyerDetails: {
      companyName: "Musterfirma AG",
      firstName: "Vijay",
      surName: "Ambaliya",
      streetAddress: "India, Gujarat",
      houseNumber: "42A",
      postalCode: "10115",
      city: "Berlin",
    },
    documentType: "Document",
    documentReferenceNumber: "doc1234",
    headerDetails: [
      { label: "DocumentDetails1", value: "Detail 1 Value" },
      { label: "DocumentDetails2", value: "Detail 2 Value" },
      { label: "DocumentDetails3", value: "Detail 3 Value" },
      { label: "DocumentDetails4", value: "Detail 4 Value" },
    ],
  },
};
