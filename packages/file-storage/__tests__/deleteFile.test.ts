import { describe, it, expect } from "bun:test";
import "./testSetup";

describe("deleteFile", () => {
  it("deletes with path derived from full CDN URL", async () => {
    const { deleteFile } = await import("../src/processors/deleteFile");
    // Create a temp upload to then delete
    const { uploadFileFromBuffer } = await import("../src/processors/uploadFileFromBuffer");
    const tmp = Buffer.from("delete-me");
    const url = await uploadFileFromBuffer(tmp, "__test__/folder/a/b/c.txt");
    await expect(deleteFile(url)).resolves.toBeUndefined();
  });

  it("strips zone prefix if present in path", async () => {
    const { deleteFile } = await import("../src/processors/deleteFile");
    const { uploadFileFromBuffer } = await import("../src/processors/uploadFileFromBuffer");
    const tmp = Buffer.from("zoned");
    const url = await uploadFileFromBuffer(tmp, "__test__/folder/file.txt");
    const zone = process.env.BUNNY_STORAGE_ZONE_NAME!;
    const withZone = `/${zone}/` + url.replace(/^https?:\/\/[^/]+\//i, "");
    await expect(deleteFile(withZone)).resolves.toBeUndefined();
  });

  it("drops host-like first segment when not a full URL", async () => {
    const { deleteFile } = await import("../src/processors/deleteFile");
    const { uploadFileFromBuffer } = await import("../src/processors/uploadFileFromBuffer");
    const tmp = Buffer.from("host-like");
    const url = await uploadFileFromBuffer(tmp, "__test__/folder/file");
    const suffix = url.replace(/^https?:\/\/[^/]+\//i, "");
    const fakeHostPrefixed = `example.com/${suffix}`;
    await expect(deleteFile(fakeHostPrefixed)).resolves.toBeUndefined();
  });

  it("throws on missing pathname", async () => {
    const { deleteFile } = await import("../src/processors/deleteFile");
    // @ts-expect-error runtime validation
    await expect(deleteFile(undefined)).rejects.toThrow(/File name is required/);
  });

  it("throws when Bunny returns non-200", async () => {
    const { deleteFile } = await import("../src/processors/deleteFile");
    await expect(deleteFile("__test__/folder/missing-hopefully.bin")).rejects.toThrow(/Failed to delete/);
  });
});
