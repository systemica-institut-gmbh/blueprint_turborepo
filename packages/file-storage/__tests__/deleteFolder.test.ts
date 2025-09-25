import { describe, expect, test } from "bun:test";
import "./setup";
import { ensureDbConnected, SAMPLE_PDF_PATH } from "./setup";
import mongoose from "mongoose";
import fs from "fs/promises";
import { getBunnyApi as bunnyApi } from "../src/configs/bunny";
import { deleteFolder } from "../src/processors/deleteFolder";
import { uploadFileFromBuffer } from "../src/processors/uploadFileFromBuffer";
import { BUNNY_TEST_ROOT_DIR } from "./setup";

describe("deleteFolder", () => {
  test("recursively deletes a folder prefix", async () => {
    await ensureDbConnected();
    const api = bunnyApi();
    const base = `${BUNNY_TEST_ROOT_DIR}/deleteFolder-folder`;
    const sample = await fs.readFile(SAMPLE_PDF_PATH);
    await uploadFileFromBuffer(sample, `${base}/a.pdf`, {
      encrypt: false,
      uploader: { id: new mongoose.Types.ObjectId(), model: "User" },
      mime: "application/pdf",
    });
    await uploadFileFromBuffer(sample, `${base}/sub/b.pdf`, {
      encrypt: false,
      uploader: { id: new mongoose.Types.ObjectId(), model: "User" },
      mime: "application/pdf",
    });
    expect((await api.get(`${base}/a.pdf`)).status).toBe(200);
    expect((await api.get(`${base}/sub/b.pdf`)).status).toBe(200);
    await deleteFolder(base);
    // Poll for eventual consistency
    const waitFor404 = async (url: string) => {
      const deadline = Date.now() + 10000; // up to 10s
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const status = (await api.get(url)).status;
        if (status === 404) return;
        if (Date.now() > deadline) throw new Error(`Expected 404 for ${url}, got ${status}`);
        await new Promise((r) => setTimeout(r, 300));
      }
    };
    await waitFor404(`${base}/a.pdf`);
    await waitFor404(`${base}/sub/b.pdf`);
  });
});
