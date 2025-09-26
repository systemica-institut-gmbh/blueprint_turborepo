import { describe, expect, test, afterAll } from "bun:test";
import "./setup";
import { ensureDbConnected } from "./setup";
import fs from "fs/promises";
import mongoose from "mongoose";
import { uploadFileFromBuffer } from "../src/processors/uploadFileFromBuffer";
import { downloadFile } from "../src/processors/downloadFile";
import {
  BUNNY_TEST_ROOT_DIR,
  TMP_DOWNLOAD_DIR,
  SAMPLE_PDF_PATH,
} from "./setup";
import { File } from "../src/models/file";
import {
  getBunnyApi as bunnyApi,
  getBunnyPullBaseUrl,
} from "../src/configs/bunny";

afterAll(async () => {
  // delete bunny folder
  const api = bunnyApi();
  await api.delete(BUNNY_TEST_ROOT_DIR);
});

describe("downloadFile", () => {
  test("downloads plain file", async () => {
    await ensureDbConnected();
    const buf = await fs.readFile(SAMPLE_PDF_PATH);
    const key = `${BUNNY_TEST_ROOT_DIR}/downloadFile-plain.pdf`;
    // upload file first since we're using it as the basis for the download
    const file: File = await uploadFileFromBuffer(buf, key, {
      encrypt: false,
      uploader: { id: new mongoose.Types.ObjectId(), model: "User" },
      mime: "application/pdf",
    });
    // download file that we just uploaded
    const local = await downloadFile(file.cdnUrl as string, TMP_DOWNLOAD_DIR);
    const read = await fs.readFile(local);
    expect(Buffer.compare(read, buf)).toBe(0);
  });

  test("downloads encrypted file", async () => {
    await ensureDbConnected();
    const buf = await fs.readFile(SAMPLE_PDF_PATH);
    const key = `${BUNNY_TEST_ROOT_DIR}/downloadFile-encrypted.pdf`;
    const file: File = await uploadFileFromBuffer(buf, key, {
      encrypt: true,
      uploader: { id: new mongoose.Types.ObjectId(), model: "User" },
      mime: "application/pdf",
    });
    expect(file.isEncrypted).toBe(true);
    expect(file.envelope).toBeDefined();
    expect(file.cdnUrl).toContain(await getBunnyPullBaseUrl());

    // download file from cdn url without auto-decrypt
    const local = await downloadFile(
      file.cdnUrl as string,
      TMP_DOWNLOAD_DIR,
      false,
    );
    const read = await fs.readFile(local);
    expect(Buffer.compare(read, buf)).toBe(1); // should be different from the original buffer
  });

  test("downloads and auto-decrypts encrypted file", async () => {
    await ensureDbConnected();
    const buf = await fs.readFile(SAMPLE_PDF_PATH);
    const key = `${BUNNY_TEST_ROOT_DIR}/downloadFile-auto-decrypt.pdf`;
    const file: File = await uploadFileFromBuffer(buf, key, {
      encrypt: true,
      uploader: { id: new mongoose.Types.ObjectId(), model: "User" },
      mime: "application/pdf",
    });
    const local = await downloadFile(file.cdnUrl as string, TMP_DOWNLOAD_DIR);
    const read = await fs.readFile(local);
    expect(Buffer.compare(read, buf)).toBe(0);
  });
});
