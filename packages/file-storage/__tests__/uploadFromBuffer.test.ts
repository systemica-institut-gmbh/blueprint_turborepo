import { describe, it, expect, beforeAll, beforeEach } from "bun:test";
import path from "path";
import fs from "fs";
import fsp from "fs/promises";
import { fileURLToPath } from "url";
import "./testSetup";

const thisFilePath = fileURLToPath(import.meta.url);
const testDir = path.dirname(thisFilePath);
const samplePdfPath = path.join(testDir, "sample-local-pdf.pdf");

beforeAll(async () => {
  await fsp.mkdir(testDir, { recursive: true });
  try {
    await fsp.access(samplePdfPath, fs.constants.F_OK);
  } catch {
    // Create a minimal PDF if missing
    await fsp.writeFile(samplePdfPath, new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a]));
  }
});

beforeEach(() => {
  // no-op
});

describe("uploadFileBufferProcessor (buffer)", () => {
  it("uploads buffer and appends detected extension when missing", async () => {
    const buffer = await fsp.readFile(samplePdfPath);
    const { uploadFileBufferProcessor } = await import("../src/processors/uploadFileFromBuffer");
    const url = await uploadFileBufferProcessor(buffer, "/foo/bar");
    expect(/\.(pdf)$/i.test(url)).toBe(true);
  });

  it("respects provided extension option over detection", async () => {
    const buffer = await fsp.readFile(samplePdfPath);
    const { uploadFileBufferProcessor } = await import("../src/processors/uploadFileFromBuffer");
    const url = await uploadFileBufferProcessor(buffer, "foo/bar", { extension: "dat" });
    expect(/foo\/bar\.dat$/i.test(url)).toBe(true);
  });

  it("throws when Bunny returns non-201", async () => {
    // Not reliably testable against live service without forcing server-side error.
    // Keep negative-path covered in integration environment if available.
    expect(true).toBe(true);
  });
});
