import { describe, expect, it } from "bun:test";
import { generateBasicQrCodeProcessor } from "../generateBasicQrCode";

describe("generateBasicQrCodeProcessor", () => {
  it("should generate a QR code data URL for valid input (defaults)", async () => {
    const basicQrCode = await generateBasicQrCodeProcessor("hello world", {
      dotColor: "#ff0",
    });
    expect(basicQrCode).toBeDefined();
    expect(typeof basicQrCode).toBe("string");
    expect(basicQrCode.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("should throw on empty string", async () => {
    const basicQrCode = generateBasicQrCodeProcessor("", {
      dotColor: "#000000",
    });
    expect(basicQrCode).rejects.toBeDefined();
  });

  it("should throw on whitespace-only string", async () => {
    const basicQrCode = generateBasicQrCodeProcessor("   \t\n", {
      dotColor: "#000000",
    });
    expect(basicQrCode).rejects.toBeDefined();
  });

  it("should generate different URLs for different texts (same options)", async () => {
    const options = {
      dotColor: "#000000",
      backgroundColor: "#ffffff",
      margin: 4,
      errorCorrectionLevel: "M" as const,
      width: 300,
    };
    const a = await generateBasicQrCodeProcessor("A", options);
    const b = await generateBasicQrCodeProcessor("B", options);
    expect(a).not.toBe(b);
  });
});
