import { describe, it, expect } from "bun:test";
import "./setup";
import { BUNNY_TEST_ROOT_DIR, BUNNY_READY } from "./setup";
import { getBunnyApi } from "../src/configs/bunny";
import { uploadFileFromBuffer } from "../src/services/uploadFileFromBuffer";
import { deleteFile } from "../src/services/deleteFile";

describe("https-bunny deleteFile", () => {
  it("deletes a single object", async () => {
    if (!BUNNY_READY) {
      expect(true).toBe(true);
      return;
    }
    const api = getBunnyApi();
    const sample = Buffer.from("to be deleted", "utf8");
    const key = `${BUNNY_TEST_ROOT_DIR}/to-delete.txt`;
    await uploadFileFromBuffer(sample, key, {
      encrypt: false,
      mime: "text/plain",
    });
    expect((await api.get(key)).status).toBe(200);
    await deleteFile(key);
    const after = await api.get(key);
    expect(after.status).not.toBe(200);
  });
});
