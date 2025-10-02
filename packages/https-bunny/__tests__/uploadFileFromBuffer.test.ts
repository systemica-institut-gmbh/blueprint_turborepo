import { describe, it, expect } from "bun:test";
import "./setup";
import { BUNNY_TEST_ROOT_DIR, BUNNY_READY } from "./setup";
import { getBunnyApi } from "../src/configs/bunny";
import { downloadFile } from "../src/processors/downloadFile";
import fs from "fs/promises";
import path from "path";
import { uploadFileFromBuffer } from "../src/processors/uploadFileFromBuffer";

describe("https-bunny uploadFileFromBuffer", () => {
  it("uploads plain buffer and verifies content", async () => {
    if (!BUNNY_READY) {
      expect(true).toBe(true);
      return;
    }
    const api = getBunnyApi();
    const sample = Buffer.from("hello world", "utf8");
    const key = `${BUNNY_TEST_ROOT_DIR}/buf-plain.txt`;
    const out = await uploadFileFromBuffer(sample, key, {
      mime: "text/plain",
    });
    expect(out.cdnUrl).toBeDefined();
    const res = await api.get(key);
    expect(res.status).toBe(200);
    expect(String(res.data)).toBe("hello world");
  });

  it("uploads buffer and downloads correctly", async () => {
    if (!BUNNY_READY) {
      expect(true).toBe(true);
      return;
    }
    const api = getBunnyApi();
    const sample = Buffer.from("test data", "utf8");
    const key = `${BUNNY_TEST_ROOT_DIR}/buf-test.txt`;
    const out = await uploadFileFromBuffer(sample, key, {
      mime: "text/plain",
    });
    const res = await api.get(key);
    expect(res.status).toBe(200);
    const tmpDir = path.join(__dirname, "tmp-download");
    const saved = await downloadFile(out.cdnUrl, tmpDir);
    const read = await fs.readFile(saved, "utf8");
    expect(read).toBe("test data");
  });
});
