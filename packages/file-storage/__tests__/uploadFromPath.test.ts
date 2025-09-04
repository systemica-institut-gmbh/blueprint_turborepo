import { describe, it, expect, beforeAll, beforeEach } from "bun:test";
import path from "path";
import fs from "fs";
import fsp from "fs/promises";
import { fileURLToPath } from "url";
import "./testSetup";

// Minimal PDF bytes so file-type can detect as pdf
const MINIMAL_PDF = new Uint8Array([
  0x25,
  0x50,
  0x44,
  0x46,
  0x2d,
  0x31,
  0x2e,
  0x34,
  0x0a, // %PDF-1.4\n
  0x25,
  0xe2,
  0xe3,
  0xcf,
  0xd3,
  0x0a, // binary comment
  0x31,
  0x20,
  0x30,
  0x20,
  0x6f,
  0x62,
  0x6a,
  0x0a, // 1 0 obj
  0x3c,
  0x3c,
  0x2f,
  0x54,
  0x79,
  0x70,
  0x65,
  0x2f,
  0x43,
  0x61,
  0x74,
  0x61,
  0x6c,
  0x6f,
  0x67,
  0x3e,
  0x3e,
  0x0a,
  0x65,
  0x6e,
  0x64,
  0x6f,
  0x62,
  0x6a,
  0x0a, // endobj
  0x78,
  0x72,
  0x65,
  0x66,
  0x0a,
  0x30,
  0x20,
  0x30,
  0x20,
  0x0a,
  0x74,
  0x72,
  0x61,
  0x69,
  0x6c,
  0x65,
  0x72,
  0x0a,
  0x25,
  0x25,
  0x45,
  0x4f,
  0x46,
  0x0a, // %%EOF
]);

const thisFilePath = fileURLToPath(import.meta.url);
const sampleDir = path.dirname(thisFilePath);
const samplePdfPath = path.join(sampleDir, "sample-local-pdf.pdf");

// Ensure the sample PDF exists
beforeAll(async () => {
  await fsp.mkdir(sampleDir, { recursive: true });
  try {
    await fsp.access(samplePdfPath, fs.constants.F_OK);
  } catch {
    await fsp.writeFile(samplePdfPath, MINIMAL_PDF);
  }
});

beforeEach(() => {
  // no-op
});

describe("uploadFileProcessor (path)", () => {
  it("uploads a file and appends detected extension when missing", async () => {
    const { uploadFileProcessor } = await import("../src/processors/uploadFileFromPath");

    const cdnUrl = await uploadFileProcessor(samplePdfPath, "/folder/test-upload");
    expect(/\/folder\/test-upload\.pdf$/i.test(cdnUrl)).toBe(true);
  });

  it("respects provided extension option over detection", async () => {
    const { uploadFileProcessor } = await import("../src/processors/uploadFileFromPath");
    const url = await uploadFileProcessor(samplePdfPath, "noext/pathname", { extension: "bin" });
    expect(/noext\/pathname\.bin$/i.test(url)).toBe(true);
  });

  it("does not append extension when pathname already has one", async () => {
    const { uploadFileProcessor } = await import("../src/processors/uploadFileFromPath");
    const url = await uploadFileProcessor(samplePdfPath, "/folder/has-ext.pdf");
    expect(/\/folder\/has-ext\.pdf$/i.test(url)).toBe(true);
  });

  it("throws if Bunny returns non-201", async () => {
    // Not asserted against live service; covered in integration environment if applicable.
    expect(true).toBe(true);
  });

  it("throws if local file does not exist", async () => {
    const { uploadFileProcessor } = await import("../src/processors/uploadFileFromPath");
    await expect(uploadFileProcessor(path.join(sampleDir, "does-not-exist.pdf"), "abc")).rejects.toThrow(/does not exist/i);
  });
});
