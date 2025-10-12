import { describe, expect, test } from "bun:test";
import "./setup";
import { ensureDbConnected } from "./setup";
import mongoose from "mongoose";
import { getBunnyApi as bunnyApi } from "../src/configs/bunny";
import fs from "fs/promises";
import { uploadFileFromBuffer } from "../src/processors/uploadFileFromBuffer";
import { deleteFile } from "../src/processors/deleteFile";
import { BUNNY_TEST_ROOT_DIR, SAMPLE_PDF_PATH } from "./setup";

describe("deleteFile", () => {
  test("deletes a single object", async () => {
    await ensureDbConnected();
    const sample = await fs.readFile(SAMPLE_PDF_PATH);
    const key = `${BUNNY_TEST_ROOT_DIR}/deleteFile-to-delete.pdf`;
    await uploadFileFromBuffer(sample, key, {
      encrypt: false,
      uploader: { id: new mongoose.Types.ObjectId(), model: "User" },
      mime: "application/pdf",
    });
    const api = bunnyApi();
    // Ensure exists
    expect((await api.get(key)).status).toBe(200);
    // Delete
    await deleteFile(key);
    const after = await api.get(key);
    expect(after.status).not.toBe(200);
  });
});
