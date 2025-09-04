import { describe, it, expect, beforeAll, beforeEach } from "bun:test";
import path from "path";
import fs from "fs";
import fsp from "fs/promises";
import { fileURLToPath } from "url";
import "./testSetup";
import crypto from "crypto";

const thisFilePath = fileURLToPath(import.meta.url);
const testDir = path.dirname(thisFilePath);
const tmpDir = path.join(testDir, "tmp-download");

beforeAll(async () => {
  await fsp.mkdir(tmpDir, { recursive: true });
});

beforeEach(async () => {
  // cleanup any prior files
  const entries = await fsp.readdir(tmpDir).catch(() => [] as string[]);
  for (const name of entries) {
    await fsp.rm(path.join(tmpDir, name), { force: true });
  }
});

describe("downloadFileProcessor (to file)", () => {
  it("uploads first, then downloads to target directory, returning local path", async () => {
    const { uploadFileBufferProcessor } = await import("../src/processors/uploadFileFromBuffer");
    const { downloadFileProcessor } = await import("../src/processors/downloadFile");

    // Use the provided sample PDF under __tests__
    const samplePath = path.join(testDir, "sample-local-pdf.pdf");
    const buffer = await fsp.readFile(samplePath);

    // Upload without extension in pathname to test auto-ext logic
    const uploadUrl = await uploadFileBufferProcessor(buffer, "/folder/file");

    const localPath = await downloadFileProcessor(uploadUrl, tmpDir);
    expect(localPath).toBe(path.join(tmpDir, "file.pdf"));

    // File contents should match uploaded content
    const saved = await fsp.readFile(localPath);
    expect(saved.equals(buffer)).toBe(true);
  });

  it("throws on missing fileUrl", async () => {
    const { downloadFileProcessor } = await import("../src/processors/downloadFile");
    // @ts-expect-error testing runtime error
    await expect(downloadFileProcessor(undefined, tmpDir)).rejects.toThrow(/File URL is required/);
  });

  it("throws on non-200 response and cleans up partial file", async () => {
    const { downloadFileProcessor } = await import("../src/processors/downloadFile");
    const pullBase = (process.env.BUNNY_PULL_ZONE_URL || "").replace(/\/+$/, "");
    const bogusUrl = `${pullBase}/__does_not_exist__/file-${crypto.randomUUID()}.bin`;
    await expect(downloadFileProcessor(bogusUrl, tmpDir)).rejects.toThrow(/Failed to download/);
    const target = path.join(tmpDir, `file-${bogusUrl.split("/").pop()}`);
    // We don't know exact name mapping here; ensure directory remains empty
    const entries = await fsp.readdir(tmpDir).catch(() => [] as string[]);
    expect(entries.length === 0).toBe(true);
  });
});
