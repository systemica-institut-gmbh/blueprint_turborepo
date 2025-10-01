import { describe, it, expect } from "bun:test";
import "./setup";
import { BUNNY_TEST_ROOT_DIR, TMP_DOWNLOAD_DIR, BUNNY_READY } from "./setup";
import { uploadFileFromBuffer } from "../src/services/uploadFileFromBuffer";
import { downloadFile } from "../src/services/downloadFile";
import fs from "fs/promises";
import path from "path";

describe("https-bunny downloadFile", () => {
  it("uploads then downloads file to disk", async () => {
    if (!BUNNY_READY) {
      expect(true).toBe(true);
      return;
    }
    const sample = Buffer.from("download me", "utf8");
    const key = `${BUNNY_TEST_ROOT_DIR}/dl.txt`;
    const up = await uploadFileFromBuffer(sample, key, {
      encrypt: false,
      mime: "text/plain",
    });
    const saved = await downloadFile(up.cdnUrl, TMP_DOWNLOAD_DIR, false);
    const read = await fs.readFile(saved);
    expect(read.toString("utf8")).toBe("download me");
  });
});
