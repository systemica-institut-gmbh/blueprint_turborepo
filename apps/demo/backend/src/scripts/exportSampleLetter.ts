import { renderPdfTemplate, exportPdf } from "@repo/pdfs";
import type { CreateProcessorParams } from "@repo/pdfs";
import fs from "fs/promises";
import path from "path";

export async function exportSampleLetter() {
  const outputDir = path.resolve(process.cwd(), "tmp");
  await fs.mkdir(outputDir, { recursive: true });

  const data: CreateProcessorParams = {
    template: {
      contentFileName: "letter" as const,
      contentVariables: {
        documentDetails: {
          logoUrl:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADElEQVR42mP8z8BQDwAFYAKT4sy2GQAAAABJRU5ErkJggg==",
          contact: ["billing@acme-corp.com", "+49 30 1234567"],
        },
        senderDetails: {
          company: "Acme Corporation GmbH",
          streetAddress: "Friedrichstrasse 123",
          postalCode: "10117",
          city: "Berlin",
          country: "Germany",
        },
        recipientDetails: {
          company: "Musterfirma AG",
          streetAddress: "42A India, Gujarat",
          postalCode: "10115",
          city: "Berlin",
          country: "Germany",
        },
        letterDetails: {
          letterType: "Dokumententyp",
          letterNumber: "DOC-1",
          letterVariables: [
            { label: "DocumentDetails1", value: "Detail 1 Value" },
          ],
          contextHead: "This is content heading",
          contextBody: "This is content body",
        },
      },
    },
    pdfFormat: "portrait",
  };

  const renderResult = await renderPdfTemplate(data);
  const pdfBuffer = await exportPdf({
    pdfFormat: data.pdfFormat,
    renderResult,
  });

  const outPath = path.join(outputDir, `sample-letter.pdf`);
  if (pdfBuffer) {
    await fs.writeFile(outPath, pdfBuffer);
  }
  return outPath;
}
