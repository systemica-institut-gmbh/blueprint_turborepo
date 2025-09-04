import { describe, it, expect, beforeEach } from "bun:test";
import "./testSetup";
import path from "path";
import { fileURLToPath } from "url";
import fsp from "fs/promises";

const thisFilePath = fileURLToPath(import.meta.url);
const testDir = path.dirname(thisFilePath);

describe("downloadFileStream (stream)", () => {
  it("uploads first, then returns a readable stream of the file", async () => {
    const { uploadFileFromBuffer } = await import("../src/processors/uploadFileFromBuffer");
    const { downloadFileStream } = await import("../src/processors/downloadFileStream");

    const samplePath = path.join(testDir, "sample-local-pdf.pdf");
    const buffer = await fsp.readFile(samplePath);

    const uploadUrl = await uploadFileFromBuffer(buffer, "/__test__/path/to/file");

    const stream = await downloadFileStream(uploadUrl);
    const received: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      stream.on("data", (chunk) => received.push(Buffer.from(chunk)));
      stream.on("end", resolve);
      stream.on("error", reject);
    });
    const all = Buffer.concat(received);
    expect(all.equals(buffer)).toBe(true);
  });
});
