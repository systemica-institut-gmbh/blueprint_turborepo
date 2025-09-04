import { describe, it, expect, beforeEach } from "bun:test";
import "./testSetup";
import fsp from "fs/promises";
import path from "path";

describe("deleteFileProcessor", () => {
  it("deletes with path derived from full CDN URL", async () => {
    const { deleteFileProcessor } = await import("../src/processors/deleteFile");
    // Create a temp upload to then delete
    const { uploadFileBufferProcessor } = await import("../src/processors/uploadFileFromBuffer");
    const tmp = Buffer.from("delete-me");
    const url = await uploadFileBufferProcessor(tmp, "/folder/a/b/c.txt");
    await expect(deleteFileProcessor(url)).resolves.toBeUndefined();
  });

  it("strips zone prefix if present in path", async () => {
    const { deleteFileProcessor } = await import("../src/processors/deleteFile");
    const { uploadFileBufferProcessor } = await import("../src/processors/uploadFileFromBuffer");
    const tmp = Buffer.from("zoned");
    const url = await uploadFileBufferProcessor(tmp, "/folder/file.txt");
    const zone = process.env.BUNNY_STORAGE_ZONE_NAME!;
    const withZone = `/${zone}/` + url.replace(/^https?:\/\/[^/]+\//i, "");
    await expect(deleteFileProcessor(withZone)).resolves.toBeUndefined();
  });

  it("drops host-like first segment when not a full URL", async () => {
    const { deleteFileProcessor } = await import("../src/processors/deleteFile");
    const { uploadFileBufferProcessor } = await import("../src/processors/uploadFileFromBuffer");
    const tmp = Buffer.from("host-like");
    const url = await uploadFileBufferProcessor(tmp, "/folder/file");
    const suffix = url.replace(/^https?:\/\/[^/]+\//i, "");
    const fakeHostPrefixed = `example.com/${suffix}`;
    await expect(deleteFileProcessor(fakeHostPrefixed)).resolves.toBeUndefined();
  });

  it("throws on missing pathname", async () => {
    const { deleteFileProcessor } = await import("../src/processors/deleteFile");
    // @ts-expect-error runtime validation
    await expect(deleteFileProcessor(undefined)).rejects.toThrow(/File name is required/);
  });

  it("throws when Bunny returns non-200", async () => {
    const { deleteFileProcessor } = await import("../src/processors/deleteFile");
    await expect(deleteFileProcessor("/folder/missing-hopefully.bin")).rejects.toThrow(/Failed to delete/);
  });
});
