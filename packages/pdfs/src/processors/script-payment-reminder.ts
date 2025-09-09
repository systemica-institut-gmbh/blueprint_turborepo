import { generatePdfProcessor } from "./generatePdfProcessor";
import { renderPdfTemplateProcessor } from "./renderPdfTemplateProcessor";
import fs from "fs";

const handler = async () => {
  const template = {
    contentFileName: "paymentReminder",
    headerVariables: {
      formData: {
        recipientDetails: {
          companyName: "Musterfirma AG",
          firstName: "Max",
          surName: "Mustermann",
          streetAddress: "Hauptstrasse",
          houseNumber: "42A",
          postalCode: "10115",
          city: "Berlin",
        },
        reminderDetails: {
          referenceNumber: "REF-2025-001",
          creationDate: "2025-01-15",
          invoiceDate: "2025-01-01",
          phone: "+49 123 456789",
        },
        senderDetails: {
          companyName: "Tech Solutions",
        },
      },
    },
    contentVariables: {
      formData: {
        total: "40.00",
        invoiceTotal: "40.00",
        paymentReminderTotal: "40.00",
        invoiceNumber: "REF-2025-001",
        isInvokePaymentReminder: true,
        invoiceId: "INV-2025-001",
        mahnungId: "MAHN-2025-001",
        dueDate: "2025-01-15",
        bank: "Deutsche Bank",
        iban: "DE89370400440532013000",
        bic: "DEUTDEBBXXX",
        qrCode1: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAACWAQMAAAAGz+OhAAAABlBMVEX///8AAABVwtN+AAAACXBIWXMAAA7EAAAOxAGVKw4bAAAA3klEQVRIic2VMRLEIAhFcSxS7hFyFI9mjuZRcoSUKTKyfDDZTSa1SKM+mj/wEaKXyIwoFJi3We+7H4OguWQ+pm0ucp8cmQpr+jTlznKlaRRGQ7DWN4o7PXvZnZmfc4CH7h7vzs6oL/Pem0EfhEmtPmtaqpTMjREfhAdSlBbyZHAwugU/C6tWKydWI/OaGCMmz3A4Mwx4sL/YeunELgsLk4Pib7a6s2vOkU+L1cqLQZ3+xSoz/P3F/dm5KLVudngz2Jqxo2gAZvuyVcyJWd+QQtx2aHfW/Kyz9fD4COwlvmu5dxjHHTGKAAAAAElFTkSuQmCC",
        qrCode2: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAACWAQMAAAAGz+OhAAAABlBMVEX///8AAABVwtN+AAAACXBIWXMAAA7EAAAOxAGVKw4bAAAA3klEQVRIic2VMRLEIAhFcSxS7hFyFI9mjuZRcoSUKTKyfDDZTSa1SKM+mj/wEaKXyIwoFJi3We+7H4OguWQ+pm0ucp8cmQpr+jTlznKlaRRGQ7DWN4o7PXvZnZmfc4CH7h7vzs6oL/Pem0EfhEmtPmtaqpTMjREfhAdSlBbyZHAwugU/C6tWKydWI/OaGCMmz3A4Mwx4sL/YeunELgsLk4Pib7a6s2vOkU+L1cqLQZ3+xSoz/P3F/dm5KLVudngz2Jqxo2gAZvuyVcyJWd+QQtx2aHfW/Kyz9fD4COwlvmu5dxjHHTGKAAAAAElFTkSuQmCC",
      },
    },
    logoVariables: {
      formData: {
        logoUrl: "",
      },
    },
    footerVariables: {
      formData: {
        senderCompanyNameOfficial: "Tech Solutions",
        senderStreetAddress: "Beispielweg 45",
        senderPostCode: "50667",
        senderPlace: "Köln",
        senderVATorTaxID: "DE123456789",
        phone: "+49 30 1234567",
        showPaymentDetails: false,
        total: "40.00",
        dueDays: "14",
        invoiceId: "INV-2025-001",
        bank: "Deutsche Bank",
        iban: "DE89370400440532013000",
        bic: "DEUTDEBBXXX",
      },
    },
  };
  const result = await renderPdfTemplateProcessor({
    template,
    pdfFormat: "portrait",
  });
  fs.writeFileSync("output-payment-reminder.html", result.htmlContent);
  const pdf = await generatePdfProcessor({
    template,
    pdfFormat: "portrait",
    renderResult: result,
  });
  fs.writeFileSync("output-payment-reminder.pdf", pdf!);
};

handler()
  .then(() => {
    console.log("DONE..........");
  })
  .catch(() => {
    console.log("ERROR......");
  });
