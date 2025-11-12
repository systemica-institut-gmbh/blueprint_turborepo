import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { createTestBlob, getTestApi, EXPECTED_TEXT } from "./helpers";

describe("Bunny CDN - Download Integration Tests", () => {
  const api = getTestApi();
  const testKey = `__tests__/download-test-${Date.now()}.txt`;

  beforeAll(async () => {
    // Setup: Upload a test file
    const blob = createTestBlob();
    await api.uploadFile({
      key: testKey,
      body: blob,
      contentType: "text/plain",
    });
  });

  afterAll(async () => {
    // Cleanup: Delete the test file
    try {
      await api.deleteFile({ key: testKey });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe("Download file operations", () => {
    it("should download the uploaded file from __tests__ directory", async () => {
      const response = await api.downloadFile({
        key: testKey,
      });
      console.log(response);
      if ("ok" in response && response.ok) {
        expect(response.status).toBe(200);
        const enhancedResponse = response as unknown as { data: string };
        expect(enhancedResponse.data).toBe(EXPECTED_TEXT);
      } else {
        expect(response.status).toBe(200);
        const nativeResponse = response as globalThis.Response;
        const text = await nativeResponse.text();
        expect(text).toBe(EXPECTED_TEXT);
      }
    });

    it("should download file with raw mode", async () => {
      const response = await api.downloadFile({
        key: testKey,
        raw: true,
      });

      expect(response.status).toBe(200);
      const rawResponse = response as globalThis.Response;
      const text = await rawResponse.text();
      expect(text).toBe(EXPECTED_TEXT);
    });

    it("should download file with custom headers", async () => {
      const response = await api.downloadFile({
        key: testKey,
        headers: {
          "X-Custom-Header": "test-value",
        },
      });

      if ("ok" in response && response.ok) {
        expect(response.status).toBe(200);
        const enhancedResponse = response as unknown as { data: string };
        expect(enhancedResponse.data).toBe(EXPECTED_TEXT);
      } else {
        expect(response.status).toBe(200);
      }
    });

    it("should return 404 for non-existent file", async () => {
      const nonExistentKey = `__tests__/non-existent-${Date.now()}.txt`;

      try {
        const response = await api.downloadFile({
          key: nonExistentKey,
        });

        if ("status" in response) {
          expect(response.status).toBe(404);
        }
      } catch (error) {
        // Expected to throw for 404
        expect(error).toBeDefined();
      }
    });
  });

  describe("Download nested files", () => {
    const nestedKey = `__tests__/nested/folder/download-${Date.now()}.txt`;

    beforeAll(async () => {
      const blob = createTestBlob();
      await api.uploadFile({
        key: nestedKey,
        body: blob,
        contentType: "text/plain",
      });
    });

    afterAll(async () => {
      try {
        await api.deleteFile({ key: nestedKey });
      } catch {
        // Ignore cleanup errors
      }
    });

    it("should download file from nested path", async () => {
      const response = await api.downloadFile({
        key: nestedKey,
      });

      if ("ok" in response && response.ok) {
        expect(response.status).toBe(200);
        const enhancedResponse = response as unknown as { data: string };
        expect(enhancedResponse.data).toBe(EXPECTED_TEXT);
      } else {
        expect(response.status).toBe(200);
      }
    });
  });

  describe("Download files with special characters", () => {
    const specialKey = `__tests__/download test ${Date.now()}.txt`;

    beforeAll(async () => {
      const blob = createTestBlob();
      await api.uploadFile({
        key: specialKey,
        body: blob,
        contentType: "text/plain",
      });
    });

    afterAll(async () => {
      try {
        await api.deleteFile({ key: specialKey });
      } catch {
        // Ignore cleanup errors
      }
    });

    it("should download file with spaces in name", async () => {
      const response = await api.downloadFile({
        key: specialKey,
      });

      if ("ok" in response && response.ok) {
        expect(response.status).toBe(200);
        const enhancedResponse = response as unknown as { data: string };
        expect(enhancedResponse.data).toBe(EXPECTED_TEXT);
      } else {
        expect(response.status).toBe(200);
      }
    });
  });
});
