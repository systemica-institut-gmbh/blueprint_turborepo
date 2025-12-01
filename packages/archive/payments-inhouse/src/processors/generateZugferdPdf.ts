// packages/payments-inhouse/src/processors/generateZugferdPdf.ts
import { 
  createProcessorTask, 
  getTaskStatus, 
  downloadResult 
} from "@repo/fileapi";
import { renderPdfTemplate, exportPdf } from "@repo/pdfs";
import { uploadFileFromBuffer } from "@repo/file-storage";
import { toFileApiFormat } from "../utils/toFileApiFormat";
import type { Invoice } from "@repo/billings/models/invoice";

/**
 * Generate ZUGFeRD PDF for invoice
 * 
 * Steps:
 * 1. Create base PDF from HTML template
 * 2. Convert invoice to FileAPI format
 * 3. Submit to FileAPI for ZUGFeRD generation
 * 4. Poll for completion
 * 5. Download and upload to CDN
 * 
 * @param invoice - Invoice to generate PDF for
 * @returns PDF URL and buffer
 */
export async function generateZugferdPdfProcessor(invoice: Invoice): Promise<{
  pdfUrl: string;
  pdfBuffer: Buffer;
}> {
  console.info(`Generating ZUGFeRD PDF for invoice ${invoice.invoiceNumber}`);

  try {
    // Step 1: Create base PDF using existing template
    const renderResult = await renderPdfTemplate({
      template: {
        contentFileName: "invoice",
        contentVariables: {
          // Document details
          documentDetails: {
            logoUrl: "", // Add your logo base64 here
            contact: "",
          },
          
          // Seller details
          sellerDetails: {
            company: invoice.seller.name,
            firstname: "",
            surname: "",
            streetAddress: invoice.seller.address.street,
            postalCode: invoice.seller.address.postalCode,
            city: invoice.seller.address.city,
            country: invoice.seller.address.country,
            vatId: invoice.seller.vatId,
          },
          
          // Buyer details
          buyerDetails: {
            company: invoice.buyer.companyName || "",
            firstname: invoice.buyer.name.split(" ")[0] || "",
            surname: invoice.buyer.name.split(" ").slice(1).join(" ") || "",
            streetAddress: invoice.buyer.address.street,
            postalCode: invoice.buyer.address.postalCode,
            city: invoice.buyer.address.city,
            country: invoice.buyer.address.country,
            vatId: invoice.buyer.vatId,
          },
          
          // Invoice details
          invoiceDetails: {
            invoiceNumber: invoice.invoiceNumber,
            invoiceDate: invoice.issueDate.toISOString().split('T')[0],
            invoiceDueDays: 14, // Default due days
            clientNumber: "",
            orderNumber: "",
          },
          
          // Payment details
          paymentDetails: {
            paymentProcessor: "inhouse",
            paymentMethod: "bank_transfer",
            currency: invoice.currency as "EUR" | "USD" | "CHF",
            lineItems: invoice.items.map((item) => ({
              description: item.description,
              quantity: item.quantity,
              unitPriceIncludingVat: (item.unitPrice * (1 + item.vatRate / 100)).toFixed(2),
              discount: item.discount,
              vatRate: item.vatRate,
              totalIncludingVat: item.total.toFixed(2),
            })),
            bankTransfer: {
              iban: invoice.seller.bankDetails.iban,
              bic: invoice.seller.bankDetails.bic,
              bankName: invoice.seller.bankDetails.bankName,
              accountHolder: invoice.seller.bankDetails.accountHolder,
              reference: invoice.invoiceNumber,
            },
          },
        },
      },
    });

    // Generate PDF from render result
    const basePdf = await exportPdf({
      template: {
        contentFileName: "invoice",
        contentVariables: {} as any, // Dummy, already rendered
      },
      pdfFormat: "portrait",
      renderResult,
    });

    if (!basePdf) {
      throw new Error("Failed to generate base PDF");
    }

    // Step 2: Convert invoice to FileAPI format
    const fileApiPayload = toFileApiFormat(invoice);

    // Step 3: Submit to FileAPI for ZUGFeRD generation
    const { task_id } = await createProcessorTask("e_document_generation", {
      file: basePdf,
      options: {
        document_data: JSON.stringify(fileApiPayload),
        zugferd_profile: invoice.zugferdProfile,
        e_document_type: invoice.type,
        validate_compliance: true,
      },
    });

    console.info(`FileAPI task created: ${task_id}`);

    // Step 4: Poll for completion (max 60 seconds)
    const maxWaitMs = 60_000;
    const startTime = Date.now();

    while (Date.now() - startTime < maxWaitMs) {
      const status = await getTaskStatus(task_id);

      if (status.status === "SUCCESS") {
        console.info(`FileAPI task completed: ${task_id}`);

        // Step 5: Download ZUGFeRD PDF
        const zugferdPdf = await downloadResult(task_id);
        const pdfBuffer = Buffer.from(zugferdPdf);

        // Step 6: Upload to CDN
        const year = invoice.issueDate.getFullYear();
        const month = String(invoice.issueDate.getMonth() + 1).padStart(2, "0");
        const filename = `${invoice.invoiceNumber}_ZUGFeRD.pdf`;
        const path = `invoices/${year}/${month}/${filename}`;

        const file = await uploadFileFromBuffer(pdfBuffer, path, {
          extension: "pdf",
          mime: "application/pdf",
        });

        return {
          pdfUrl: file.cdnUrl as string,
          pdfBuffer,
        };
      }

      if (status.status === "FAILURE") {
        throw new Error(`ZUGFeRD generation failed: ${status.error}`);
      }

      // Still processing, wait 2 seconds
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }

    throw new Error("ZUGFeRD generation timeout after 60 seconds");
  } catch (error) {
    console.error(`Failed to generate ZUGFeRD PDF for ${invoice.invoiceNumber}:`, error);
    throw error;
  }
}

// Export processor for task queue
export const generateZugferdPdfProcessor = generateZugferdPdfProcessor;