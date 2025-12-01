// packages/payments-inhouse/src/processors/emailInvoice.ts
import { sendEmailProcessor } from "@repo/shared/processors/email/sendEmailProcessor";
import type { Invoice } from "@repo/billings/models/invoice";

/**
 * Email invoice PDF with payment instructions
 * 
 * @param invoice - Invoice to email
 * @param pdfUrl - URL to PDF file
 * @param pdfBuffer - PDF buffer for attachment
 */
export async function emailInvoiceProcessor(
  invoice: Invoice,
  pdfUrl: string,
  pdfBuffer: Buffer
): Promise<void> {
  console.info(`Emailing invoice ${invoice.invoiceNumber} to ${invoice.buyer.email}`);

  try {
    // Create email HTML directly (without template processor if it doesn't support 'template' property)
    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .header {
              background-color: #f4f4f4;
              padding: 20px;
              text-align: center;
            }
            .content {
              padding: 20px;
            }
            .button {
              display: inline-block;
              padding: 10px 20px;
              background-color: #007bff;
              color: white;
              text-decoration: none;
              border-radius: 5px;
              margin: 20px 0;
            }
            .payment-details {
              background-color: #f9f9f9;
              padding: 15px;
              margin: 20px 0;
              border-left: 4px solid #007bff;
            }
            .footer {
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #ddd;
              font-size: 12px;
              color: #666;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Invoice ${invoice.invoiceNumber}</h1>
            </div>
            <div class="content">
              <p>Dear ${invoice.buyer.name},</p>
              
              <p>Thank you for your business. Please find attached your invoice.</p>
              
              <div class="payment-details">
                <h3>Payment Details</h3>
                <p><strong>Amount:</strong> ${invoice.grandTotal.toFixed(2)} ${invoice.currency}</p>
                <p><strong>Due Date:</strong> ${invoice.dueDate?.toLocaleDateString("en-US", { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                <p><strong>Invoice Number:</strong> ${invoice.invoiceNumber}</p>
              </div>
              
              <h3>Bank Transfer Details</h3>
              <p>Please use the following details for your payment:</p>
              <ul>
                <li><strong>IBAN:</strong> ${invoice.seller.bankDetails.iban}</li>
                <li><strong>BIC:</strong> ${invoice.seller.bankDetails.bic}</li>
                <li><strong>Bank:</strong> ${invoice.seller.bankDetails.bankName}</li>
                <li><strong>Reference:</strong> ${invoice.invoiceNumber} (Important: Please include this reference)</li>
              </ul>
              
              <a href="${pdfUrl}" class="button">Download Invoice PDF</a>
              
              <p>If you have any questions about this invoice, please don't hesitate to contact us.</p>
            </div>
            <div class="footer">
              <p>Best regards,<br>
              ${invoice.seller.name}</p>
              <p>This is an automated email. Please do not reply to this message.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    // Send email with PDF attachment
    await sendEmailProcessor(
      {
        to: invoice.buyer.email,
        subject: `Invoice ${invoice.invoiceNumber} - ${invoice.grandTotal.toFixed(2)} ${invoice.currency}`,
        html: emailHtml,
        attachments: [
          {
            filename: `${invoice.invoiceNumber}.pdf`,
            content: pdfBuffer,
            contentType: "application/pdf",
          },
        ],
      },
      {} // Empty emailParams object as second argument
    );

    console.info(`Invoice email sent successfully: ${invoice.invoiceNumber}`);
  } catch (error) {
    console.error(`Failed to email invoice ${invoice.invoiceNumber}:`, error);
    throw error;
  }
}