import { renderPdfTemplateProcessor } from "./renderPdfTemplateProcessor";

const handler = async () => {
  const template = {
    contentFileName: "test",
    headerVariables: {
      formData: {
        shippingAddress: {
          companyName: "Musterfirma AG",
          firstName: "Max",
          surName: "Mustermann",
          streetAddress: "Hauptstrasse",
          houseNumber: "42A",
          postalCode: "10115",
          city: "Berlin",
        },
        recipientDetails: {
          companyName: "Musterfirma AG",
          firstName: "Max",
          surName: "Mustermann",
          streetAddress: "Hauptstrasse",
          houseNumber: "42A",
          postalCode: "10115",
          city: "Berlin",
        },
        invoiceDetails: {
          invoiceNumber: "INV-2025-001",
          invoiceDate: "2025-09-03",
          phone: "+49 123 456789",
        },
        senderDetails: {
          companyName: "Tech Solutions",
          streetAddress: "Hauptstrasse",
          houseNumber: "42A",
          postalCode: "10115",
          city: "Berlin",
          vatId: "DE328932264",
          phone: "+49 123 456789",
        },
        headerDetails: [
          { headerVariable: "Payment Terms", headerValue: "14 days net" },
          { headerVariable: "Currency", headerValue: "EUR" },
          {
            headerVariable: "Contact",
            headerValue: "billing@techsolutions.de",
          },
        ],
        documentType: "Invoice",
      },
    },
    contentVariables: {},
    logoVariables: {
      formData: {
        logoUrl:
          "https://www.google.com/images/branding/googlelogo/1x/googlelogo_color_272x92dp.png",
      },
    },
    footerVariables: {
      formData: {
        senderCompanyNameOfficial: "Tech Solutions",
        senderStreetAddress: "Punagam 200",
        senderPostCode: "395010",
        senderPlace: "Surat",
        senderVATorTaxID: "DE328932264",
        phone: "+49 123 456789",
        paymentMethod: "Bank Transfer",
        total: 100,
        invoiceId: "INV-2025-001",
        bank: "Bank",
        iban: "IBAN",
        bic: "BIC",
        qrCode: "https://www.google.com/images/branding/googlelogo/1x/googlelogo_color_272x92dp.png",
      },
    },
  };
  await renderPdfTemplateProcessor({ template, pdfFormat: "portrait" });
};

handler()
  .then(() => {
    console.log("DONE..........");
  })
  .catch(() => {
    console.log("ERROR......");
  });
