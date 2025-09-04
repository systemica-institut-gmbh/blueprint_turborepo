import { describe, it, expect } from "bun:test";
import "./testSetup";
import path from "path";
import fsp from "fs/promises";
import fs from "fs";
import { fileURLToPath } from "url";

describe("deleteFolder", () => {
  it("uploads multiple files under __test__/folder then deletes the folder", async () => {
    const { uploadFileFromBuffer } = await import("../src/processors/uploadFileFromBuffer");
    const { deleteFolder } = await import("../src/processors/deleteFolder");
    const { bunnyApi } = await import("../src/configs");

    const thisFilePath = fileURLToPath(import.meta.url);
    const testDir = path.dirname(thisFilePath);
    const samplePdfPath = path.join(testDir, "sample-local-pdf.pdf");

    try {
      await fsp.access(samplePdfPath, fs.constants.F_OK);
    } catch {
      // Minimal PDF header bytes if missing
      await fsp.writeFile(samplePdfPath, new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x0a]));
    }

    const buffer = await fsp.readFile(samplePdfPath);

    const names = ["a", "b", "c"].map((n) => `file-${n}-${Date.now()}`);
    const urls: string[] = [];
    for (const name of names) {
      const url = await uploadFileFromBuffer(buffer, `__test__/folder/${name}`);
      urls.push(url);
    }

    // Delete the folder
    await deleteFolder("__test__/folder");

    // Verify folder is empty via storage API directory listing
    const api = bunnyApi();
    const listRes = await api.get("__test__/folder");
    const entries: any[] = Array.isArray(listRes.data) ? listRes.data : [];
    expect(entries.length).toBe(0);
  });
});
