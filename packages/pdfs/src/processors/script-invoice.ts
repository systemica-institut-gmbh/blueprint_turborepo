import { generatePdfProcessor } from "./generatePdfProcessor";
import { renderPdfTemplateProcessor } from "./renderPdfTemplateProcessor";
import fs from "fs";

const handler = async () => {
  const template = {
    contentFileName: "invoice",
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
          firstName: "Vijay",
          surName: "Ambaliya",
          streetAddress: "India, Gujarat",
          houseNumber: "42A",
          postalCode: "395010",
          city: "Surat",
        },
        invoiceDetails: {
          invoiceNumber: "INV-2025-001",
          invoiceDate: "2025-09-03",
          phone: "+49 123 456789",
        },
        senderDetails: {
          companyName: "Tech Solutions",
        },
      },
    },
    contentVariables: {
      formData: {
        total: "3,456.49",
      },
      lineItems: [
        {
          description:
            "Premium Software License - Enterprise Plan (01.01.2025 - 31.12.2025)",
          quantity: "1",
          unitPrice: "999.00",
          discount: "0%",
          vat: "19%",
          lineTotal: "999.00",
        },
        {
          description:
            "Technical Support Package - 24/7 Support (01.01.2025 - 31.12.2025)",
          quantity: "1",
          unitPrice: "199.50",
          discount: "0%",
          vat: "19%",
          lineTotal: "199.50",
        },
        {
          description:
            "Setup and Configuration - One-time Service (01.01.2025 - 31.12.2025)",
          quantity: "1",
          unitPrice: "49.00",
          discount: "0%",
          vat: "19%",
          lineTotal: "49.00",
        },
        {
          description:
            "Data Migration Service - Professional Services (15.01.2025 - 30.01.2025)",
          quantity: "2",
          unitPrice: "150.00",
          discount: "10%",
          vat: "19%",
          lineTotal: "270.00",
        },
        {
          description:
            "API Integration - Custom Development (01.02.2025 - 28.02.2025)",
          quantity: "1",
          unitPrice: "750.00",
          discount: "0%",
          vat: "19%",
          lineTotal: "750.00",
        },
        {
          description:
            "Training Sessions - On-site Training (01.03.2025 - 15.03.2025)",
          quantity: "3",
          unitPrice: "200.00",
          discount: "15%",
          vat: "19%",
          lineTotal: "510.00",
        },
        {
          description:
            "Cloud Storage - Premium Storage (01.01.2025 - 31.12.2025)",
          quantity: "1",
          unitPrice: "89.99",
          discount: "0%",
          vat: "19%",
          lineTotal: "89.99",
        },
        {
          description:
            "Security Audit - Compliance Check (01.04.2025 - 30.04.2025)",
          quantity: "1",
          unitPrice: "450.00",
          discount: "0%",
          vat: "19%",
          lineTotal: "450.00",
        },
        {
          description:
            "Backup Service - Automated Backup (01.01.2025 - 31.12.2025)",
          quantity: "1",
          unitPrice: "25.00",
          discount: "0%",
          vat: "19%",
          lineTotal: "25.00",
        },
        {
          description:
            "Performance Monitoring - Real-time Analytics (01.01.2025 - 31.12.2025)",
          quantity: "1",
          unitPrice: "120.00",
          discount: "5%",
          vat: "19%",
          lineTotal: "114.00",
        },
      ],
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
        showPaymentDetails: true,
        total: "3,456.49",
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
  fs.writeFileSync("output-invoice.html", result.htmlContent);
  const pdf = await generatePdfProcessor({
    template,
    pdfFormat: "portrait",
    renderResult: result,
  });
  fs.writeFileSync("output-invoice.pdf", pdf!);
};

handler()
  .then(() => {
    console.log("DONE..........");
  })
  .catch(() => {
    console.log("ERROR......");
  });
