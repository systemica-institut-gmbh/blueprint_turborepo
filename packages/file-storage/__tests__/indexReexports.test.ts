import { describe, it, expect } from "bun:test";
import "./testSetup";

describe("processors index re-exports", () => {
  it("exposes all processor functions", async () => {
    const processors = await import("../src/processors");
    expect(typeof processors.uploadFileFromPath).toBe("function");
    expect(typeof processors.uploadFileFromBuffer).toBe("function");
    expect(typeof processors.downloadFile).toBe("function");
    expect(typeof processors.downloadFileStream).toBe("function");
    expect(typeof processors.deleteFile).toBe("function");
    expect(typeof processors.deleteFolder).toBe("function");
  });
});
