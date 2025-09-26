import { describe, expect, test } from "bun:test";
import "./setup";
import { ensureDbConnected } from "./setup";
import mongoose from "mongoose";
import fs from "fs/promises";
import {
  getBunnyApi as bunnyApi,
  getBunnyPullBaseUrl,
} from "../src/configs/bunny";
import { uploadFileFromBuffer } from "../src/processors/uploadFileFromBuffer";
import { File as FileModel } from "../src/models/file";
import { BUNNY_TEST_ROOT_DIR, SAMPLE_PDF_PATH } from "./setup";

describe("uploadFileFromBuffer", () => {
  test("uploads plain buffer and returns File doc", async () => {
    await ensureDbConnected();
    const samplePdf = await fs.readFile(SAMPLE_PDF_PATH);
    const key = `${BUNNY_TEST_ROOT_DIR}/uploadFileFromBuffer-plain.pdf`;
    const file = await uploadFileFromBuffer(samplePdf, key, {
      encrypt: false,
      uploader: { id: new mongoose.Types.ObjectId(), model: "User" },
      mime: "application/pdf",
    });
    expect(file).toBeDefined();
    expect(file.cdnUrl).toContain(await getBunnyPullBaseUrl());
    const inDb = await FileModel.findOne({
      _id: (file as unknown as { _id: string })._id,
    });
    expect(inDb).not.toBeNull();
    expect(inDb!.isEncrypted).toBe(false);

    // Verify it's present remotely
    const api = bunnyApi();
    const res = await api.get(key);
    expect(res.status).toBe(200);
  });

  test("uploads encrypted buffer and returns File doc with envelope", async () => {
    await ensureDbConnected();
    const samplePdf = await fs.readFile(SAMPLE_PDF_PATH);
    const key = `${BUNNY_TEST_ROOT_DIR}/uploadFileFromBuffer-encrypted.pdf`;
    const file = await uploadFileFromBuffer(samplePdf, key, {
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
