import type { CreditNoteContentVariables } from "../../src/schemas/documents/creditNote";
import type { InvoiceContentVariables } from "../../src/schemas/documents/invoice";
import type { LetterContentVariables } from "../../src/schemas/documents/letter";
import type { PaymentReminderContentVariables } from "../../src/schemas/documents/paymentReminder";

export const formDataInvoice = {
  contentFileName: "invoice" as const,
  contentVariables: {
    documentDetails: {
      logoUrl:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAACWAQMAAAAGz+OhAAAABlBMVEX///8AAABVwtN+AAAACXBIWXMAAA7EAAAOxAGVKw4bAAAA3klEQVRIic2VMRLEIAhFcSxS7hFyFI9mjuZRcoSUKTKyfDDZTSa1SKM+mj/wEaKXyIwoFJi3We+7H4OguWQ+pm0ucp8cmQpr+jTlznKlaRRGQ7DWN4o7PXvZnZmfc4CH7h7vzs6oL/Pem0EfhEmtPmtaqpTMjREfhAdSlBbyZHAwugU/C6tWKydWI/OaGCMmz3A4Mwx4sL/YeunELgsLk4Pib7a6s2vOkU+L1cqLQZ3+xSoz/P3F/dm5KLVudngz2Jqxo2gAZvuyVcyJWd+QQtx2aHfW/Kyz9fD4COwlvmu5dxjHHTGKAAAAAElFTkSuQmCC",
      contact: ["billing@acme-corp.com", "+49 30 1234567"],
      qrCode:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAACWAQMAAAAGz+OhAAAABlBMVEX///8AAABVwtN+AAAACXBIWXMAAA7EAAAOxAGVKw4bAAAA3klEQVRIic2VMRLEIAhFcSxS7hFyFI9mjuZRcoSUKTKyfDDZTSa1SKM+mj/wEaKXyIwoFJi3We+7H4OguWQ+pm0ucp8cmQpr+jTlznKlaRRGQ7DWN4o7PXvZnZmfc4CH7h7vzs6oL/Pem0EfhEmtPmtaqpTMjREfhAdSlBbyZHAwugU/C6tWKydWI/OaGCMmz3A4Mwx4sL/YeunELgsLk4Pib7a6s2vOkU+L1cqLQZ3+xSoz/P3F/dm5KLVudngz2Jqxo2gAZvuyVcyJWd+QQtx2aHfW/Kyz9fD4COwlvmu5dxjHHTGKAAAAAElFTkSuQmCC",
    },
    sellerDetails: {
      company: "Acme Corporation GmbH",
      firstname: "Hans",
      surname: "Müller",
      streetAddress: "Friedrichstrasse 123",
      postalCode: "10117",
      city: "Berlin",
      country: "Germany",
      vatId: "DE276543210",
    },
    buyerDetails: {
      company: "Globex AG",
      firstname: "Sophie",
      surname: "Keller",
      streetAddress: "Bahnhofstrasse 10",
      postalCode: "8001",
      city: "Zürich",
      country: "Switzerland",
      vatId: "CHE105839201",
    },
    shippingDetails: {
      company: "Globex AG",
      firstname: "Sophie",
      surname: "Keller",
      streetAddress: "Bahnhofstrasse 10",
      postalCode: "8001",
      city: "Zürich",
      country: "Switzerland",
    },
    paymentDetails: {
      paymentMethod: "bank_transfer",
      currency: "EUR",
      lineItems: [
        {
          description: "Dell XPS 15 Laptop",
          quantity: 1,
          unitPriceIncludingVat: 1999.0,
          discount: 5,
          vatRate: 19,
          totalIncludingVat: 1899.05,
        },
        {
          description: "Dell Docking Station",
          quantity: 2,
          unitPriceIncludingVat: 249.0,
          discount: 0,
          vatRate: 19,
          totalIncludingVat: 498.0,
        },
      ],
      bankTransfer: {
        bank: "Deutsche Bank",
        iban: "DE75512108001245126199",
        bic: "DEUTDEFFXXX",
      },
    },
    invoiceDetails: {
      invoiceStatus: "paid",
      invoiceNumber: "INV-2025-001",
      invoiceDate: "2025-09-21",
      invoiceDueDays: 30,
      clientNumber: "C-45891",
      orderNumber: "ORD-88421",
    },
  } as InvoiceContentVariables,
};

export const formDataLetter = {
  contentFileName: "letter" as const,
  contentVariables: {
    documentDetails: {
      logoUrl:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAACWAQMAAAAGz+OhAAAABlBMVEX///8AAABVwtN+AAAACXBIWXMAAA7EAAAOxAGVKw4bAAAA3klEQVRIic2VMRLEIAhFcSxS7hFyFI9mjuZRcoSUKTKyfDDZTSa1SKM+mj/wEaKXyIwoFJi3We+7H4OguWQ+pm0ucp8cmQpr+jTlznKlaRRGQ7DWN4o7PXvZnZmfc4CH7h7vzs6oL/Pem0EfhEmtPmtaqpTMjREfhAdSlBbyZHAwugU/C6tWKydWI/OaGCMmz3A4Mwx4sL/YeunELgsLk4Pib7a6s2vOkU+L1cqLQZ3+xSoz/P3F/dm5KLVudngz2Jqxo2gAZvuyVcyJWd+QQtx2aHfW/Kyz9fD4COwlvmu5dxjHHTGKAAAAAElFTkSuQmCC",
      contact: ["billing@acme-corp.com", "+49 30 1234567"],
      qrCode:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAACWAQMAAAAGz+OhAAAABlBMVEX///8AAABVwtN+AAAACXBIWXMAAA7EAAAOxAGVKw4bAAAA3klEQVRIic2VMRLEIAhFcSxS7hFyFI9mjuZRcoSUKTKyfDDZTSa1SKM+mj/wEaKXyIwoFJi3We+7H4OguWQ+pm0ucp8cmQpr+jTlznKlaRRGQ7DWN4o7PXvZnZmfc4CH7h7vzs6oL/Pem0EfhEmtPmtaqpTMjREfhAdSlBbyZHAwugU/C6tWKydWI/OaGCMmz3A4Mwx4sL/YeunELgsLk4Pib7a6s2vOkU+L1cqLQZ3+xSoz/P3F/dm5KLVudngz2Jqxo2gAZvuyVcyJWd+QQtx2aHfW/Kyz9fD4COwlvmu5dxjHHTGKAAAAAElFTkSuQmCC",
    },
    senderDetails: {
      company: "Acme Corporation GmbH",
      firstname: "Hans",
      surname: "Müller",
      streetAddress: "Friedrichstrasse 123",
      postalCode: "10117",
      city: "Berlin",
      country: "Germany",
      vatId: "DE276543210",
    },
    recipientDetails: {
      company: "Musterfirma AG",
      firstname: "Vijay",
      surname: "Ambaliya",
      streetAddress: "42A India, Gujarat",
      postalCode: "10115",
      city: "Berlin",
      country: "Germany",
      vatId: "DE276543211",
    },
    letterDetails: {
      letterType: "Dokumententyp",
      letterNumber: "DOC-1",
      letterVariables: [
        { label: "DocumentDetails1", value: "Detail 1 Value" },
        { label: "DocumentDetails2", value: "Detail 2 Value" },
        { label: "DocumentDetails3", value: "Detail 3 Value" },
        { label: "DocumentDetails4", value: "Detail 4 Value" },
      ],
      contextHead: "This is content heading",
      contextBody: "This is content body",
    },
  } as LetterContentVariables,
};

export const formDataCreditNote = {
  contentFileName: "creditNote" as const,
  contentVariables: {
    documentDetails: {
      logoUrl:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAACWAQMAAAAGz+OhAAAABlBMVEX///8AAABVwtN+AAAACXBIWXMAAA7EAAAOxAGVKw4bAAAA3klEQVRIic2VMRLEIAhFcSxS7hFyFI9mjuZRcoSUKTKyfDDZTSa1SKM+mj/wEaKXyIwoFJi3We+7H4OguWQ+pm0ucp8cmQpr+jTlznKlaRRGQ7DWN4o7PXvZnZmfc4CH7h7vzs6oL/Pem0EfhEmtPmtaqpTMjREfhAdSlBbyZHAwugU/C6tWKydWI/OaGCMmz3A4Mwx4sL/YeunELgsLk4Pib7a6s2vOkU+L1cqLQZ3+xSoz/P3F/dm5KLVudngz2Jqxo2gAZvuyVcyJWd+QQtx2aHfW/Kyz9fD4COwlvmu5dxjHHTGKAAAAAElFTkSuQmCC",
      contact: ["billing@acme-corp.com", "+49 30 1234567"],
      qrCode:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAACWAQMAAAAGz+OhAAAABlBMVEX///8AAABVwtN+AAAACXBIWXMAAA7EAAAOxAGVKw4bAAAA3klEQVRIic2VMRLEIAhFcSxS7hFyFI9mjuZRcoSUKTKyfDDZTSa1SKM+mj/wEaKXyIwoFJi3We+7H4OguWQ+pm0ucp8cmQpr+jTlznKlaRRGQ7DWN4o7PXvZnZmfc4CH7h7vzs6oL/Pem0EfhEmtPmtaqpTMjREfhAdSlBbyZHAwugU/C6tWKydWI/OaGCMmz3A4Mwx4sL/YeunELgsLk4Pib7a6s2vOkU+L1cqLQZ3+xSoz/P3F/dm5KLVudngz2Jqxo2gAZvuyVcyJWd+QQtx2aHfW/Kyz9fD4COwlvmu5dxjHHTGKAAAAAElFTkSuQmCC",
    },
    sellerDetails: {
      company: "Acme Corporation GmbH",
      firstname: "Hans",
      surname: "Müller",
      streetAddress: "Friedrichstrasse 123",
      postalCode: "10117",
      city: "Berlin",
      country: "Germany",
      vatId: "DE276543210",
    },
    buyerDetails: {
      company: "Globex AG",
      firstname: "Sophie",
      surname: "Keller",
      streetAddress: "Bahnhofstrasse 10",
      postalCode: "8001",
      city: "Zürich",
      country: "Switzerland",
      vatId: "CHE105839201",
    },
    shippingDetails: {
      company: "Globex AG",
      firstname: "Sophie",
      surname: "Keller",
      streetAddress: "Bahnhofstrasse 10",
      postalCode: "8001",
      city: "Zürich",
      country: "Switzerland",
    },
    paymentDetails: {
      currency: "EUR",
      lineItems: [
        {
          description: "Dell XPS 15 Laptop",
          quantity: 1,
          unitPriceIncludingVat: 1999.0,
          discount: 5,
          vatRate: 19,
          totalIncludingVat: 1899.05,
        },
        {
          description: "Dell Docking Station",
          quantity: 2,
          unitPriceIncludingVat: 249.0,
          discount: 0,
          vatRate: 19,
          totalIncludingVat: 498.0,
        },
      ],
    },
    invoiceDetails: {
      invoiceNumber: "INV-2025-001",
      invoiceDate: "2025-08-30",
      invoiceDueDays: 30,
      clientNumber: "CLI-20456",
      orderNumber: "ORD-88991",
    },
    creditNoteDetails: {
      creditNoteStatus: "pending",
      creditNoteNumber: "CN-2025-001",
    },
  } as CreditNoteContentVariables,
};

export const formDataPaymentReminder = {
  contentFileName: "paymentReminder" as const,
  contentVariables: {
    documentDetails: {
      logoUrl:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAACWAQMAAAAGz+OhAAAABlBMVEX///8AAABVwtN+AAAACXBIWXMAAA7EAAAOxAGVKw4bAAAA3klEQVRIic2VMRLEIAhFcSxS7hFyFI9mjuZRcoSUKTKyfDDZTSa1SKM+mj/wEaKXyIwoFJi3We+7H4OguWQ+pm0ucp8cmQpr+jTlznKlaRRGQ7DWN4o7PXvZnZmfc4CH7h7vzs6oL/Pem0EfhEmtPmtaqpTMjREfhAdSlBbyZHAwugU/C6tWKydWI/OaGCMmz3A4Mwx4sL/YeunELgsLk4Pib7a6s2vOkU+L1cqLQZ3+xSoz/P3F/dm5KLVudngz2Jqxo2gAZvuyVcyJWd+QQtx2aHfW/Kyz9fD4COwlvmu5dxjHHTGKAAAAAElFTkSuQmCC",
      contact: ["billing@acme-corp.com", "+49 30 1234567"],
      qrCode:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAACWAQMAAAAGz+OhAAAABlBMVEX///8AAABVwtN+AAAACXBIWXMAAA7EAAAOxAGVKw4bAAAA3klEQVRIic2VMRLEIAhFcSxS7hFyFI9mjuZRcoSUKTKyfDDZTSa1SKM+mj/wEaKXyIwoFJi3We+7H4OguWQ+pm0ucp8cmQpr+jTlznKlaRRGQ7DWN4o7PXvZnZmfc4CH7h7vzs6oL/Pem0EfhEmtPmtaqpTMjREfhAdSlBbyZHAwugU/C6tWKydWI/OaGCMmz3A4Mwx4sL/YeunELgsLk4Pib7a6s2vOkU+L1cqLQZ3+xSoz/P3F/dm5KLVudngz2Jqxo2gAZvuyVcyJWd+QQtx2aHfW/Kyz9fD4COwlvmu5dxjHHTGKAAAAAElFTkSuQmCC",
    },
    sellerDetails: {
      company: "Acme Corporation GmbH",
      firstname: "Hans",
      surname: "Müller",
      streetAddress: "Friedrichstrasse 123",
      postalCode: "10117",
      city: "Berlin",
      country: "Germany",
      vatId: "DE276543210",
    },
    buyerDetails: {
      company: "Globex AG",
      firstname: "Sophie",
      surname: "Keller",
      streetAddress: "Bahnhofstrasse 10",
      postalCode: "8001",
      city: "Zürich",
      country: "Switzerland",
      vatId: "CHE105839201",
    },
    invoiceDetails: {
      invoiceStatus: "pending",
      invoiceNumber: "INV-2025-001",
      invoiceDate: "2025-09-21",
      invoiceTotal: 367.89,
      invoiceDueDays: 30,
      clientNumber: "C-45891",
      orderNumber: "ORD-88421",
    },
    paymentDetails: {
      currency: "EUR",
      bankTransfer: {
        bank: "Deutsche Bank",
        iban: "DE75512108001245126199",
        bic: "DEUTDEFFXXX",
      },
    },
    paymentReminderDetails: {
      paymentReminderStatus: "pending",
      paymentReminderNumber: "MAHN-2025-001",
      paymentReminderDate: "2025-01-15",
      paymentReminderTotal: 50.0,
      paymentReminderDueDays: 20,
      paymentReminderQrCode:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAACWAQMAAAAGz+OhAAAABlBMVEX///8AAABVwtN+AAAACXBIWXMAAA7EAAAOxAGVKw4bAAAA3klEQVRIic2VMRLEIAhFcSxS7hFyFI9mjuZRcoSUKTKyfDDZTSa1SKM+mj/wEaKXyIwoFJi3We+7H4OguWQ+pm0ucp8cmQpr+jTlznKlaRRGQ7DWN4o7PXvZnZmfc4CH7h7vzs6oL/Pem0EfhEmtPmtaqpTMjREfhAdSlBbyZHAwugU/C6tWKydWI/OaGCMmz3A4Mwx4sL/YeunELgsLk4Pib7a6s2vOkU+L1cqLQZ3+xSoz/P3F/dm5KLVudngz2Jqxo2gAZvuyVcyJWd+QQtx2aHfW/Kyz9fD4COwlvmu5dxjHHTGKAAAAAElFTkSuQmCC",
      addPaymentReminderCost: true,
    },
  } as PaymentReminderContentVariables,
};
