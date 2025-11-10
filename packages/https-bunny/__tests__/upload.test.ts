import { describe, it, expect, afterAll } from "bun:test";
import { createTestBlob, getTestApi } from "./helpers";

describe("Bunny CDN - Upload Integration Tests", () => {
  const api = getTestApi();
  const testKeys: string[] = [];

  afterAll(async () => {
    // Cleanup all uploaded files
    for (const key of testKeys) {
      try {
        await api.deleteFile({ key });
      } catch {
        // Ignore cleanup errors
      }
    }
  });

  describe("Upload file operations", () => {
    it("should upload a text file to __tests__ directory", async () => {
      const testKey = `__tests__/upload-test-${Date.now()}.txt`;
      testKeys.push(testKey);

      const blob = createTestBlob();

      const response = await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
      });

      if ("ok" in response) {
        expect(response.ok).toBe(true);
        expect(response.status).toBe(201);
      } else {
        expect(response.status).toBe(201);
      }
    });

    it("should upload file with custom headers", async () => {
      const testKey = `__tests__/upload-headers-${Date.now()}.txt`;
      testKeys.push(testKey);

      const blob = createTestBlob();

      const response = await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
        headers: {
          "X-Custom-Header": "test-value",
        },
      });

      if ("ok" in response) {
        expect(response.ok).toBe(true);
        expect(response.status).toBe(201);
      } else {
        expect(response.status).toBe(201);
      }
    });

    it("should upload file with checksum", async () => {
      const testKey = `__tests__/upload-checksum-${Date.now()}.txt`;
      testKeys.push(testKey);

      const blob = createTestBlob();

      const response = await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
        checksum: "test-checksum",
      });

      if ("ok" in response) {
        expect(response.ok).toBe(true);
        expect(response.status).toBe(201);
      } else {
        expect(response.status).toBe(201);
      }
    });

    it("should upload file with raw mode", async () => {
      const testKey = `__tests__/upload-raw-${Date.now()}.txt`;
      testKeys.push(testKey);

      const blob = createTestBlob();

      const response = await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
        raw: true,
      });

      expect(response.status).toBe(201);
    });

    it("should throw error when uploading without body", async () => {
      const testKey = `__tests__/upload-no-body-${Date.now()}.txt`;

      await expect(
        api.uploadFile({
          key: testKey,
          body: null,
          contentType: "text/plain",
        }),
      ).rejects.toThrow("uploadFile requires a body");
    });

    it("should upload file with nested path", async () => {
      const testKey = `__tests__/nested/folder/upload-${Date.now()}.txt`;
      testKeys.push(testKey);

      const blob = createTestBlob();

      const response = await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
      });

      if ("ok" in response) {
        expect(response.ok).toBe(true);
        expect(response.status).toBe(201);
      } else {
        expect(response.status).toBe(201);
      }
    });
  });

  describe("Upload file with special characters", () => {
    it("should upload file with spaces in name", async () => {
      const testKey = `__tests__/upload test ${Date.now()}.txt`;
      testKeys.push(testKey);

      const blob = createTestBlob();

      const response = await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
      });

      if ("ok" in response) {
        expect(response.ok).toBe(true);
        expect(response.status).toBe(201);
      } else {
        expect(response.status).toBe(201);
      }
    });

    it("should upload file with special characters in name", async () => {
      const testKey = `__tests__/upload-special-@-${Date.now()}.txt`;
      testKeys.push(testKey);

      const blob = createTestBlob();

      const response = await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
      });

      if ("ok" in response) {
        expect(response.ok).toBe(true);
        expect(response.status).toBe(201);
      } else {
        expect(response.status).toBe(201);
      }
    });
  });
});
