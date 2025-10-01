import { describe, it, expect } from "bun:test";
import "./setup";
import { BUNNY_TEST_ROOT_DIR, BUNNY_READY } from "./setup";
import { getBunnyApi } from "../src/configs/bunny";
import { downloadFile } from "../src/services/downloadFile";
import fs from "fs/promises";
import path from "path";
import { uploadFileFromBuffer } from "../src/services/uploadFileFromBuffer";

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
      encrypt: false,
      mime: "text/plain",
    });
    expect(out.cdnUrl).toBeDefined();
    const res = await api.get(key);
    expect(res.status).toBe(200);
    expect(String(res.data)).toBe("hello world");
  });

  it("uploads encrypted buffer and downloads/decrypts correctly", async () => {
    if (!BUNNY_READY) {
      expect(true).toBe(true);
      return;
    }
    const api = getBunnyApi();
    const sample = Buffer.from("secret data", "utf8");
    const key = `${BUNNY_TEST_ROOT_DIR}/buf-encrypted.txt`;
    const out = await uploadFileFromBuffer(sample, key, {
      encrypt: true,
      mime: "text/plain",
    });
    expect(out.isEncrypted).toBe(true);
    expect(out.envelope).toBeDefined();
    const res = await api.get(key);
    expect(res.status).toBe(200);
    // Encrypted object should not equal original plaintext
    expect(String(res.data)).not.toBe("secret data");

    // Now download and auto-decrypt by providing the envelope
    const tmpDir = path.join(__dirname, "tmp-download");
    const saved = await downloadFile(out.cdnUrl, tmpDir, true, {
      envelope: out.envelope as Record<string, unknown>,
    });
    const read = await fs.readFile(saved, "utf8");
    expect(read).toBe("secret data");
  });
});
