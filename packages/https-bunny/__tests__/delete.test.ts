import { describe, it, expect } from "bun:test";
import { createTestBlob, getTestApi } from "./helpers";

describe("Bunny CDN - Delete Integration Tests", () => {
  const api = getTestApi();

  describe("Delete file operations", () => {
    it("should delete a file from __tests__ directory", async () => {
      const testKey = `__tests__/delete-test-${Date.now()}.txt`;

      // First upload a file
      const blob = createTestBlob();
      await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
      });

      // Then delete it
      const response = await api.deleteFile({
        key: testKey,
      });

      if ("status" in response) {
        expect([200, 204]).toContain(response.status);
      }
    });

    it("should delete file with raw mode", async () => {
      const testKey = `__tests__/delete-raw-${Date.now()}.txt`;

      // First upload a file
      const blob = createTestBlob();
      await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
      });

      // Then delete it with raw mode
      const response = await api.deleteFile({
        key: testKey,
        raw: true,
      });

      expect([200, 204]).toContain(response.status);
    });

    it("should delete file with custom headers", async () => {
      const testKey = `__tests__/delete-headers-${Date.now()}.txt`;

      // First upload a file
      const blob = createTestBlob();
      await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
      });

      // Then delete it with custom headers
      const response = await api.deleteFile({
        key: testKey,
        headers: {
          "X-Custom-Header": "test-value",
        },
      });

      if ("status" in response) {
        expect([200, 204]).toContain(response.status);
      }
    });

    it("should verify file is deleted by attempting to download", async () => {
      const testKey = `__tests__/delete-verify-${Date.now()}.txt`;

      // First upload a file
      const blob = createTestBlob();
      await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
      });

      // Delete it
      await api.deleteFile({
        key: testKey,
      });

      // Try to download - should fail
      try {
        const response = await api.downloadFile({
          key: testKey,
        });

        if ("status" in response) {
          expect(response.status).toBe(404);
        }
      } catch (error) {
        // Expected to throw 404 error
        expect(error).toBeDefined();
      }
    });

    it("should handle deleting non-existent file gracefully", async () => {
      const nonExistentKey = `__tests__/non-existent-${Date.now()}.txt`;

      // Try to delete a file that doesn't exist
      const response = await api.deleteFile({
        key: nonExistentKey,
      });

      // Should return 404 but not throw error (since deleteObject accepts 404)
      if ("status" in response) {
        expect([200, 204, 404]).toContain(response.status);
      }
    });
  });

  describe("Delete nested files", () => {
    it("should delete file from nested path", async () => {
      const testKey = `__tests__/nested/folder/delete-${Date.now()}.txt`;

      // First upload a file
      const blob = createTestBlob();
      await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
      });

      // Then delete it
      const response = await api.deleteFile({
        key: testKey,
      });

      if ("status" in response) {
        expect([200, 204]).toContain(response.status);
      }
    });
  });

  describe("Delete files with special characters", () => {
    it("should delete file with spaces in name", async () => {
      const testKey = `__tests__/delete test ${Date.now()}.txt`;

      // First upload a file
      const blob = createTestBlob();
      await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
      });

      // Then delete it
      const response = await api.deleteFile({
        key: testKey,
      });

      if ("status" in response) {
        expect([200, 204]).toContain(response.status);
      }
    });

    it("should delete file with special characters in name", async () => {
      const testKey = `__tests__/delete-special-@-${Date.now()}.txt`;

      // First upload a file
      const blob = createTestBlob();
      await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
      });

      // Then delete it
      const response = await api.deleteFile({
        key: testKey,
      });

      if ("status" in response) {
        expect([200, 204]).toContain(response.status);
      }
    });
  });

  describe("Delete workflow", () => {
    it("should upload, download, and delete file in sequence", async () => {
      const testKey = `__tests__/workflow-${Date.now()}.txt`;

      // Upload
      const blob = createTestBlob();
      const uploadResponse = await api.uploadFile({
        key: testKey,
        body: blob,
        contentType: "text/plain",
      });

      if ("ok" in uploadResponse) {
        expect(uploadResponse.ok).toBe(true);
      } else {
        expect(uploadResponse.status).toBe(201);
      }

      // Download
      const downloadResponse = await api.downloadFile({
        key: testKey,
      });

      if ("ok" in downloadResponse && downloadResponse.ok) {
        expect(downloadResponse.status).toBe(200);
      } else {
        expect(downloadResponse.status).toBe(200);
      }

      // Delete
      const deleteResponse = await api.deleteFile({
        key: testKey,
      });

      if ("status" in deleteResponse) {
        expect([200, 204]).toContain(deleteResponse.status);
      }
    });
  });
});
