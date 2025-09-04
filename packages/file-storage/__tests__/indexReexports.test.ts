import { describe, it, expect } from "bun:test";
import "./testSetup";

describe("processors index re-exports", () => {
  it("exposes all processor functions", async () => {
    const processors = await import("../src/processors");
    expect(typeof processors.uploadFileProcessor).toBe("function");
    expect(typeof processors.uploadFileBufferProcessor).toBe("function");
    expect(typeof processors.downloadFileProcessor).toBe("function");
    expect(typeof processors.downloadFileStreamProcessor).toBe("function");
    expect(typeof processors.deleteFileProcessor).toBe("function");
  });
});
