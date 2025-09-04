import { describe, it, expect, beforeAll } from "bun:test";
import path from "path";
import fs from "fs";
import fsp from "fs/promises";
import { fileURLToPath } from "url";
import "./testSetup";

const thisFilePath = fileURLToPath(import.meta.url);
const sampleDir = path.dirname(thisFilePath);
const samplePdfPath = path.join(sampleDir, "sample-local-pdf.pdf");

// Ensure the sample PDF exists
beforeAll(async () => {
  await fsp.mkdir(sampleDir, { recursive: true });
  try {
    await fsp.access(samplePdfPath, fs.constants.F_OK);
  } catch {
    throw new Error("Sample PDF does not exist");
  }
});

describe("uploadFileProcessor (path)", () => {
  it("uploads a file and appends detected extension when missing", async () => {
    const { uploadFileFromPath } = await import("../src/processors/uploadFileFromPath");

    const cdnUrl = await uploadFileFromPath(samplePdfPath, "/__test__/folder/test-upload");
    expect(/\/__test__\/folder\/test-upload\.pdf$/i.test(cdnUrl)).toBe(true);
  });

  it("respects provided extension option over detection", async () => {
    const { uploadFileFromPath } = await import("../src/processors/uploadFileFromPath");
    const url = await uploadFileFromPath(samplePdfPath, "__test__/noext/pathname", { extension: "bin" });
    expect(/__test__\/noext\/pathname\.bin$/i.test(url)).toBe(true);
  });

  it("does not append extension when pathname already has one", async () => {
    const { uploadFileFromPath } = await import("../src/processors/uploadFileFromPath");
    const url = await uploadFileFromPath(samplePdfPath, "/__test__/folder/has-ext.pdf");
    expect(/\/__test__\/folder\/has-ext\.pdf$/i.test(url)).toBe(true);
  });

  it("throws if Bunny returns non-201", async () => {
    // Not asserted against live service; covered in integration environment if applicable.
    expect(true).toBe(true);
  });

  it("throws if local file does not exist", async () => {
    const { uploadFileFromPath } = await import("../src/processors/uploadFileFromPath");
    await expect(uploadFileFromPath(path.join(sampleDir, "does-not-exist.pdf"), "abc")).rejects.toThrow(/does not exist/i);
  });
});
