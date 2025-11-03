import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import fs from "fs/promises";
import path from "path";
import { PDFDocument } from "pdf-lib";

import { mergePdf } from "../src/processors/mergePdf";
import { renderPdfTemplate } from "../src/processors/renderPdfTemplate";
import { exportPdf } from "../src/processors/exportPdf";
import type { CreateProcessorParams } from "../src/types/pdf";

describe("mergePdf", () => {
  const testDir = path.join(__dirname, "test-output");
  let testPdf1: string;
  let testPdf2: string;

  beforeAll(async () => {
    await fs.mkdir(testDir, { recursive: true });

    const letterData: CreateProcessorParams = {
      template: {
        contentFileName: "letter" as const,
        contentVariables: {
          documentDetails: {
            logoUrl:
              "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADElEQVR42mP8z8BQDwAFYAKT4sy2GQAAAABJRU5ErkJggg==",
            contact: ["test@example.com"],
          },
          senderDetails: {
            company: "Test Sender Corp",
            streetAddress: "123 Test St",
            postalCode: "12345",
            city: "Test City",
            country: "Testland",
          },
          recipientDetails: {
            company: "Test Recipient Inc",
            streetAddress: "456 Test Ave",
            postalCode: "67890",
            city: "Test Town",
            country: "Testland",
          },
          letterDetails: {
            letterType: "Test Letter",
            letterNumber: "TEST-001",
            letterVariables: [{ label: "TestVar", value: "Test Value" }],
            contextHead: "Test Heading",
            contextBody: "This is a test letter body for merge testing.",
          },
        },
      },
      pdfFormat: "portrait" as const,
    };

    const renderResult1 = await renderPdfTemplate(letterData);
    const pdfBuffer1 = await exportPdf({
      pdfFormat: letterData.pdfFormat!,
      renderResult: renderResult1,
    });

    testPdf1 = path.join(testDir, "test-letter-1.pdf");
    if (pdfBuffer1) {
      await fs.writeFile(testPdf1, pdfBuffer1);
    }

    const renderResult2 = await renderPdfTemplate(letterData);
    const pdfBuffer2 = await exportPdf({
      pdfFormat: letterData.pdfFormat!,
      renderResult: renderResult2,
    });

    testPdf2 = path.join(testDir, "test-letter-2.pdf");
    if (pdfBuffer2) {
      await fs.writeFile(testPdf2, pdfBuffer2);
    }
  });

  afterAll(async () => {
    try {
      await fs.rm(testDir, { recursive: true, force: true });
    } catch (error) {
      console.warn("Failed to clean up test directory:", error);
    }
  });

  describe("Basic merging functionality", () => {
    it("should merge multiple PDFs into a single PDF (buffer output)", async () => {
      const result = await mergePdf({
        inputFilePaths: [testPdf1, testPdf2],
        outputType: "buffer",
      });

      expect(result).toBeInstanceOf(Buffer);
      expect((result as Buffer).length).toBeGreaterThan(0);

      const pdfDoc = await PDFDocument.load(result as Buffer);
      expect(pdfDoc.getPageCount()).toBe(2);
    });

    it("should merge a single PDF", async () => {
      const result = await mergePdf({
        inputFilePaths: testPdf1,
        outputType: "buffer",
      });

      expect(result).toBeInstanceOf(Buffer);

      const pdfDoc = await PDFDocument.load(result as Buffer);
      expect(pdfDoc.getPageCount()).toBe(1);
    });

    it("should return base64 string when outputType is base64", async () => {
      const result = await mergePdf({
        inputFilePaths: [testPdf1, testPdf2],
        outputType: "base64",
      });

      expect(typeof result).toBe("string");
      expect((result as string).length).toBeGreaterThan(0);

      const buffer = Buffer.from(result as string, "base64");
      const pdfDoc = await PDFDocument.load(buffer);
      expect(pdfDoc.getPageCount()).toBe(2);
    });

    it("should save merged PDF to file when outputType is file", async () => {
      const outputPath = path.join(testDir, "merged-file-test.pdf");

      const result = await mergePdf({
        inputFilePaths: [testPdf1, testPdf2],
        outputType: "file",
        outputFilePath: outputPath,
      });

      expect(result).toBe(outputPath);

      const stats = await fs.stat(outputPath);
      expect(stats.size).toBeGreaterThan(0);

      const pdfBytes = await fs.readFile(outputPath);
      const pdfDoc = await PDFDocument.load(pdfBytes);
      expect(pdfDoc.getPageCount()).toBe(2);
    });
  });

  describe("Error handling", () => {
    it("should throw error when no input files provided", async () => {
      expect(
        mergePdf({
          inputFilePaths: [],
          outputType: "buffer",
        }),
      ).rejects.toThrow("At least one input file path must be provided.");
    });

    it("should throw error when file does not exist", async () => {
      expect(
        mergePdf({
          inputFilePaths: ["/nonexistent/file.pdf"],
          outputType: "buffer",
        }),
      ).rejects.toThrow("Cannot access file at /nonexistent/file.pdf.");
    });

    it("should throw error when outputFilePath is missing for file output", async () => {
      expect(
        mergePdf({
          inputFilePaths: [testPdf1],
          outputType: "file",
        }),
      ).rejects.toThrow(
        "outputFilePath must be a provided when outputType is 'file'.",
      );
    });

    it("should throw error for invalid inputFilePath type", async () => {
      const invalidInput: unknown = 123;
      expect(
        mergePdf({
          inputFilePaths: [invalidInput] as string[],
          outputType: "buffer",
        }),
      ).rejects.toThrow("Invalid inputFilePath: 123. It must be a string.");
    });
  });
});
