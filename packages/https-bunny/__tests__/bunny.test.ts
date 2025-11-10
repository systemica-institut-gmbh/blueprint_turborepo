import { describe, it, expect } from "bun:test";
import { createBunnyApi } from "../src";
import { loadConfig } from "@repo/utils";
import { resolveEnvBunnyConfig } from "../src/configs/bunny";

// Load environment configuration from .env file
loadConfig(__dirname);
resolveEnvBunnyConfig();

const createTextBlob = () => {
  const text = "This is the first line\nThis is the second line";
  const blob = new Blob([text], { type: "text/plain" });
  return blob;
};

describe("Bunny CDN Integration Tests", () => {
  const api = createBunnyApi();
  const testKey = "__tests__/test-file.txt";
  const timestamp = Date.now();
  const timestampedKey = `__tests__/test-file-${timestamp}.txt`;

  describe("File Upload, Download, and Delete Workflow", () => {
    it("should upload a text file to __tests__ directory", async () => {
      const blob = createTextBlob();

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

    it("should download the uploaded file from __tests__ directory", async () => {
      const response = await api.downloadFile({
        key: testKey,
      });

      if ("ok" in response && response.ok) {
        // Enhanced response with data property
        expect(response.status).toBe(200);
        const enhancedResponse = response as unknown as { data: string };
        expect(enhancedResponse.data).toBe(
          "This is the first line\nThis is the second line",
        );
      } else {
        // Native Response object
        expect(response.status).toBe(200);
        const nativeResponse = response as globalThis.Response;
        const text = await nativeResponse.text();
        expect(text).toBe("This is the first line\nThis is the second line");
      }
    });

    it("should delete the file from __tests__ directory", async () => {
      const response = await api.deleteFile({
        key: testKey,
      });

      if ("status" in response) {
        // Should be 200 or 204 for successful deletion
        expect([200, 204]).toContain(response.status);
      }
    });

    it("should verify file is deleted by attempting to download", async () => {
      try {
        const response = await api.downloadFile({
          key: testKey,
        });

        if ("status" in response) {
          expect(response.status).toBe(404);
        }
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });

  describe("Multiple file operations with unique names", () => {
    it("should upload file with timestamped name", async () => {
      const blob = createTextBlob();

      const response = await api.uploadFile({
        key: timestampedKey,
        body: blob,
        contentType: "text/plain",
      });

      if ("ok" in response) {
        expect(response.ok).toBe(true);
      } else {
        expect(response.status).toBe(201);
      }
    });

    it("should download the timestamped file", async () => {
      const response = await api.downloadFile({
        key: timestampedKey,
      });

      if ("ok" in response && response.ok) {
        expect(response.status).toBe(200);
        const enhancedResponse = response as unknown as { data: string };
        expect(enhancedResponse.data).toContain("This is the first line");
      } else {
        expect(response.status).toBe(200);
        const nativeResponse = response as globalThis.Response;
        const text = await nativeResponse.text();
        expect(text).toContain("This is the first line");
      }
    });

    it("should cleanup timestamped file", async () => {
      const response = await api.deleteFile({
        key: timestampedKey,
      });

      if ("status" in response) {
        expect([200, 204]).toContain(response.status);
      }
    });
  });

  describe("Raw response mode", () => {
    const rawTestKey = `__tests__/raw-test-${Date.now()}.txt`;

    it("should upload with raw mode", async () => {
      const blob = createTextBlob();

      const response = await api.uploadFile({
        key: rawTestKey,
        body: blob,
        contentType: "text/plain",
        raw: true,
      });

      expect(response.status).toBe(201);
    });

    it("should download with raw mode", async () => {
      const response = await api.downloadFile({
        key: rawTestKey,
        raw: true,
      });

      expect(response.status).toBe(200);
      const rawResponse = response as globalThis.Response;
      const text = await rawResponse.text();
      expect(text).toBe("This is the first line\nThis is the second line");
    });

    it("should delete with raw mode", async () => {
      const response = await api.deleteFile({
        key: rawTestKey,
        raw: true,
      });

      expect([200, 204]).toContain(response.status);
    });
  });
});
