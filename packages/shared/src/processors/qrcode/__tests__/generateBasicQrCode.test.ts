import { describe, expect, it } from "bun:test";
import { generateBasicQrCodeProcessor } from "../generateBasicQrCode";

describe("generateBasicQrCodeProcessor", () => {
  it("should generate a QR code data URL for valid input (defaults)", async () => {
    const basicQrCode = await generateBasicQrCodeProcessor("hello world");
    expect(basicQrCode).toBeDefined();
    expect(typeof basicQrCode).toBe("string");
    expect(basicQrCode.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("should throw on empty string", async () => {
    const basicQrCode = generateBasicQrCodeProcessor("");
    expect(basicQrCode).rejects.toBeDefined();
  });

  it("should throw on whitespace-only string", async () => {
    const basicQrCode = generateBasicQrCodeProcessor("   \t\n");
    expect(basicQrCode).rejects.toBeDefined();
  });

  it("should return the same data URL for identical text and options (cache hit)", async () => {
    const text = "Cache me";
    const options = {
      color: { dark: "#000000", light: "#ffffff" },
      margin: 4,
      errorCorrectionLevel: "M" as const,
      width: 300,
    };
    const first = await generateBasicQrCodeProcessor(text, options);
    const second = await generateBasicQrCodeProcessor(text, options);
    expect(second).toBe(first);
  });

  it("should produce different URLs when options differ (no cache collision)", async () => {
    const text = "Options differ";
    const urlDefault = await generateBasicQrCodeProcessor(text, {
      color: { dark: "#000000", light: "#ffffff" },
      margin: 4,
      errorCorrectionLevel: "M",
      width: 300,
    });
    const urlDifferent = await generateBasicQrCodeProcessor(text, {
      color: { dark: "#363F4A", light: "#ffffff" },
      margin: 4,
      errorCorrectionLevel: "M",
      width: 300,
    });
    expect(urlDifferent).not.toBe(urlDefault);
  });

  it("should treat options with different key order as equal (stable cache key)", async () => {
    const text = "Stable options order";
    const optionsA = {
      color: { dark: "#000000", light: "#ffffff" },
      margin: 4,
      errorCorrectionLevel: "M" as const,
      width: 300,
    };
    const optionsB = {
      width: 300,
      errorCorrectionLevel: "M" as const,
      margin: 4,
      color: { light: "#ffffff", dark: "#000000" },
    };
    const first = await generateBasicQrCodeProcessor(text, optionsA);
    const second = await generateBasicQrCodeProcessor(text, optionsB);
    expect(second).toBe(first);
  });

  it("should generate different URLs for different texts (same options)", async () => {
    const options = {
      color: { dark: "#000000", light: "#ffffff" },
      margin: 4,
      errorCorrectionLevel: "M" as const,
      width: 300,
    };
    const a = await generateBasicQrCodeProcessor("A", options);
    const b = await generateBasicQrCodeProcessor("B", options);
    expect(a).not.toBe(b);
  });
});
