import { describe, it, expect } from "bun:test";
import "./setup";
import { BUNNY_TEST_ROOT_DIR, BUNNY_READY } from "./setup";
import { uploadFileFromPath } from "../src/services/uploadFileFromPath";
import { getBunnyApi } from "../src/configs/bunny";
import fs from "fs/promises";
import path from "path";

describe("https-bunny uploadFileFromPath", () => {
  it("uploads file from path (plain)", async () => {
    if (!BUNNY_READY) {
      expect(true).toBe(true);
      return;
    }
    const tmp = path.join(__dirname, "sample.txt");
    await fs.writeFile(tmp, "hello from path", "utf8");
    const key = `${BUNNY_TEST_ROOT_DIR}/path-plain.txt`;
    const out = await uploadFileFromPath(tmp, key, {
      encrypt: false,
      mime: "text/plain",
    });
    expect(out.cdnUrl).toBeDefined();
    const api = getBunnyApi();
    const res = await api.get(key);
    expect(res.status).toBe(200);
    expect(String(res.data)).toBe("hello from path");
  });
});
