import { PDFDocument, rgb } from "pdf-lib";
import fs from "fs/promises";
import path from "path";
import type { MergePdfProcessorParams } from "../types/pdf";

import fontkit from "@pdf-lib/fontkit";

/**
 * Merges multiple PDFs into a single PDF based on the provided parameters.
 * Optionally adds filename annotations to each page of the merged PDFs.
 *
 * @param {Object} params - Parameters for merging PDFs.
 * @param {string[] | string} params.inputFilePaths - The paths of the PDF files to be merged.
 * @param {string} params.outputFilePath - The file path where the merged PDF will be saved. This is used only if `outputType` is 'file'.
 * @param {string} [params.outputType='base64'] - The output type ('base64', 'file', or 'buffer'). Default is 'base64'.
 * @param {string[]} [params.originalFilenameAnnotations] - Array of original filenames to display as annotations on each merged PDF.
 * @param {Object} [params.annotationStyle] - Styling options for filename annotations.
 * @returns {Promise<string | Buffer | null>} - A Promise that resolves with the merged PDF data in base64 string, buffer, or the file path.
 * @throws {Error} Throws an error if PDF merging fails or required parameters are missing.
 */
export const mergePdf = async ({
  inputFilePaths,
  outputFilePath,
  outputType = "base64",
  originalFilenameAnnotations,
  annotationStyle,
}: MergePdfProcessorParams): Promise<string | Buffer | null> => {
  // Ensure inputFilePaths is an array or a single string
  const pathsArray = Array.isArray(inputFilePaths)
    ? inputFilePaths
    : [inputFilePaths];
  if (pathsArray.length === 0) {
    throw new Error("At least one input file path must be provided.");
  }

  // Validate outputFilePath
  if (outputType === "file" && !outputFilePath) {
    throw new Error(
      "outputFilePath must be a provided when outputType is 'file'.",
    );
  }

  // Create a new PDF document for merging
  const mergedPdf = await PDFDocument.create();

  // Register fontkit for custom font embedding (required for Inter Medium font)
  mergedPdf.registerFontkit(fontkit);

  // Set up annotation style defaults
  const style = {
    x: annotationStyle?.x ?? 70,
    y: annotationStyle?.y ?? 820,
    fontSize: annotationStyle?.fontSize ?? 10,
    color: annotationStyle?.color ?? { r: 1, g: 0, b: 0 }, // Default red
  };

  // Try to load custom font if available
  let customFont = null;
  if (originalFilenameAnnotations && originalFilenameAnnotations.length > 0) {
    try {
      // Use provided font path or default to blueprint shared font location
      const fontPath =
        annotationStyle?.fontPath ||
        path.join(__dirname, "..", "..", "fonts", "Inter-Medium.ttf");

      const fontBytes = await fs.readFile(fontPath);
      customFont = await mergedPdf.embedFont(fontBytes);
    } catch (error) {
      // Font loading failed, will use default font
      console.warn("Failed to load custom font, using default font:", error);
    }
  }

  let fileIndex = 0;
  for (const inputPath of pathsArray) {
    // Validate inputPath
    if (typeof inputPath !== "string") {
      throw new Error(
        `Invalid inputFilePath: ${inputPath}. It must be a string.`,
      );
    }

    // Check if the file is accessible
    try {
      await fs.access(inputPath, fs.constants.R_OK);
    } catch {
      throw new Error(`Cannot access file at ${inputPath}.`);
    }

    // Get the annotation text for this file
    let annotationText = "";
    if (originalFilenameAnnotations && originalFilenameAnnotations[fileIndex]) {
      const filename = originalFilenameAnnotations[fileIndex];
      if (filename) {
        annotationText = filename;
        // Sanitize text to remove unsupported characters (like in docs-old implementation)
        annotationText = annotationText.replace(/̈/g, "");
      }
    }

    // Read the PDF file and load it into PDFDocument
    const pdfBytes = await fs.readFile(inputPath);
    const pdfDoc = await PDFDocument.load(pdfBytes);

    // Copy pages from the loaded PDF into the merged PDF
    const copiedPages = await mergedPdf.copyPages(
      pdfDoc,
      pdfDoc.getPageIndices(),
    );

    copiedPages.forEach((page) => {
      mergedPdf.addPage(page);

      // Add filename annotation if provided
      if (annotationText) {
        const pageIndex = mergedPdf.getPageCount() - 1;
        const targetPage = mergedPdf.getPages()[pageIndex];

        targetPage?.drawText(annotationText, {
          x: style.x,
          y: style.y,
          size: style.fontSize,
          font: customFont ?? undefined, // Convert null to undefined for PDFFont type
          color: rgb(style.color.r, style.color.g, style.color.b),
        });
      }
    });

    fileIndex++;
  }

  // Save the merged PDF as bytes
  const mergedPdfBytes = await mergedPdf.save();

  if (outputType === "base64") {
    // Convert the merged PDF bytes to a base64 string
    return Buffer.from(mergedPdfBytes).toString("base64");
  } else if (outputType === "buffer") {
    return Buffer.from(mergedPdfBytes);
  } else {
    // Save the merged PDF to the specified file path
    await fs.writeFile(outputFilePath as string, mergedPdfBytes);
    return outputFilePath as string;
  }
};
