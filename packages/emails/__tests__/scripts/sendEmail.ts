import {
  createTransport,
  verifyTransporter,
} from "../../src/processors/createTransporter";
import { renderEmailTemplateProcessor } from "../../src/processors/renderEmailTemplate";
import { sendEmailProcessor } from "../../src/processors/sendEmail";
import type { emailTemplate } from "../../src/schemas/templateParameters";
import type { sendEmail } from "../../src/schemas/email";

const handler = async () => {
  const transporter = createTransport({
    smtp: {
      host: "smtp.gmail.com",
      port: 465,
      user: "vijay.ambaliya098@gmail.com",
      password: "upvm btxp mpim qlaj",
    },
    transporterOptions: {
      debug: false,
    },
    sender: {
      from: "vijay.ambaliya098@gmail.com",
      alias: "Software Engineer",
    },
  });

  await verifyTransporter(transporter);

  const emailTemplate: emailTemplate = {
    logo: {
      logo: {
        url: "https://images.unsplash.com/photo-1599305445671-ac291c95aaa9?q=80&w=2069&auto=format&fit=crop",
        alt: "Test Logo",
        width: 150,
      },
    },
    body: {
      // letterContent: "We’re excited to connect with you. This is just a quick note to say thank you for being part of our community. <br />We’ll keep sharing updates, news, and helpful resources with you from time to time. In the meantime, feel free to reach out if you need any assistance—we’re always happy to help. <br />Stay tuned for more, and have a wonderful day!"
    },
    salutation: {
      firstname: "Srejon",
      surname: "Khan",
    },
    signoff: {
      company: "Acme Corporation GmbH",
    },
    footer: {
      company: "Acme Corporation GmbH",
      firstname: "Hans",
      surname: "Müller",
      streetAddress: "Friedrichstrasse 123",
      postalCode: "10117",
      city: "Berlin",
      vatId: "DE276543210",
      phone: "+49 30 1234567",
      email: "hans.muller@acme-corp.com",
      website: "https://www.acme-corp.com",
    },
  };
  const { html } = await renderEmailTemplateProcessor("letter", emailTemplate);

  const sendEmail: sendEmail = {
    to: {
      name: "Vijay TEST",
      address: "vijay.ambaliya098@gmail.com",
    },
    subject: "This is test email",
    html,
    attachments: [
      // 1. String content attachment (requires sizeBytes)
      {
        filename: "text-document.txt",
        content: "This is a text document with some content for testing.",
        contentType: "text/plain",
        sizeBytes: 54, // Length of the string content
        contentDisposition: "attachment"
      },
      
      // // 2. Binary content attachment (Uint8Array - sizeBytes optional)
      // {
      //   filename: "binary-data.dat",
      //   content: new Uint8Array([72, 101, 108, 108, 111, 32, 87, 111, 114, 108, 100]), // "Hello World" in bytes
      //   contentType: "application/octet-stream",
      //   contentDisposition: "attachment"
      // },
      
      // // 3. Base64 string content (requires sizeBytes)
      // {
      //   filename: "base64-image.png",
      //   content: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==", // 1x1 transparent PNG
      //   contentType: "image/png",
      //   encoding: "base64",
      //   sizeBytes: 95, // Length of base64 string
      //   contentDisposition: "attachment"
      // },
      
      // // 4. Inline attachment with CID (for embedding in HTML)
      // {
      //   filename: "inline-logo.png",
      //   content: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChAFfeTFYmwAAAABJRU5ErkJggg==",
      //   contentType: "image/png",
      //   encoding: "base64",
      //   sizeBytes: 95,
      //   cid: "logo123", // Content-ID for inline embedding
      //   contentDisposition: "inline"
      // },
      
      // // 5. PDF-like content as string (simulating file content)
      // {
      //   filename: "document.pdf",
      //   content: "%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n>>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer\n<<\n/Size 4\n/Root 1 0 R\n>>\nstartxref\n174\n%%EOF",
      //   contentType: "application/pdf",
      //   sizeBytes: 285, // Length of PDF content
      //   contentDisposition: "attachment"
      // },
      
      // // 6. Large text content (testing size limits)
      // {
      //   filename: "large-text.txt",
      //   content: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. ".repeat(100), // Repeat to make it larger
      //   contentType: "text/plain",
      //   sizeBytes: 5600, // 56 chars * 100 repetitions
      //   contentDisposition: "attachment"
      // },
      
      // // 7. CSV data attachment
      // {
      //   filename: "data-export.csv",
      //   content: "Name,Email,Age\nJohn Doe,john@example.com,30\nJane Smith,jane@example.com,25",
      //   contentType: "text/csv",
      //   sizeBytes: 73,
      //   contentDisposition: "attachment"
      // },
      
      // // 8. JSON data attachment
      // {
      //   filename: "config.json",
      //   content: JSON.stringify({ 
      //     name: "Test Config", 
      //     version: "1.0.0", 
      //     settings: { debug: true, timeout: 5000 } 
      //   }, null, 2),
      //   contentType: "application/json",
      //   sizeBytes: 89,
      //   contentDisposition: "attachment"
      // },
      
      // // 9. HTML attachment
      // {
      //   filename: "report.html",
      //   content: "<!DOCTYPE html><html><head><title>Report</title></head><body><h1>Test Report</h1><p>This is a test report.</p></body></html>",
      //   contentType: "text/html",
      //   sizeBytes: 123,
      //   contentDisposition: "attachment"
      // },
      
      // // 10. XML attachment with custom encoding
      // {
      //   filename: "data.xml",
      //   content: "<?xml version=\"1.0\" encoding=\"UTF-8\"?><root><item id=\"1\">Test Data</item></root>",
      //   contentType: "application/xml",
      //   encoding: "utf8",
      //   sizeBytes: 80,
      //   contentDisposition: "attachment"
      // }
    ],
  };

  await sendEmailProcessor(transporter, sendEmail);

  console.log(html);
};
handler()
  .then(() => console.log("DONE...."))
  .catch((err) => console.error("ERROR....", err));
