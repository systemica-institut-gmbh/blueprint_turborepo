import { describe, expect, test } from "bun:test";
import "./setup";
import { ensureDbConnected } from "./setup";
import mongoose from "mongoose";
import { getBunnyApi as bunnyApi } from "../src/configs/bunny";
import { uploadFileFromPath } from "../src/processors/uploadFileFromPath";
import { BUNNY_TEST_ROOT_DIR, SAMPLE_PDF_PATH } from "./setup";

describe("uploadFileFromPath", () => {
  test("uploads plain file from path and returns File doc", async () => {
    await ensureDbConnected();
    const filePath = SAMPLE_PDF_PATH;
    const key = `${BUNNY_TEST_ROOT_DIR}/uploadFileFromPath-plain.pdf`;
    const file = await uploadFileFromPath(filePath, key, {
      encrypt: false,
      uploader: { id: new mongoose.Types.ObjectId(), model: "User" },
      mime: "application/pdf",
    });
    expect(file).toBeDefined();
    expect(file.isEncrypted).toBe(false);

    const api = bunnyApi();
    const res = await api.get(key);
    expect(res.status).toBe(200);
  });

  test("uploads encrypted file from path and returns File doc", async () => {
    await ensureDbConnected();
    const filePath = SAMPLE_PDF_PATH;
    const key = `${BUNNY_TEST_ROOT_DIR}/uploadFileFromPath-encrypted.pdf`;
    const file = await uploadFileFromPath(filePath, key, {
      encrypt: true,
      uploader: { id: new mongoose.Types.ObjectId(), model: "User" },
      mime: "application/pdf",
    });
    expect(file).toBeDefined();
    expect(file.isEncrypted).toBe(true);
    expect(file.envelope).toBeDefined();

    const api = bunnyApi();
    const res = await api.get(key);
    expect(res.status).toBe(200);
  });
});
