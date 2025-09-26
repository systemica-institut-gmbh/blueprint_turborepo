import { describe, expect, it } from "bun:test";
import { generateBasicQrCodeProcessor } from "../src";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const artifactsDir = join(import.meta.dir, "artifacts");
const ensureArtifactsDir = () => {
  if (!existsSync(artifactsDir)) mkdirSync(artifactsDir, { recursive: true });
};
const savePng = (filename: string, dataUrl: string) => {
  ensureArtifactsDir();
  const base64 = dataUrl.split(",")[1] ?? "";
  writeFileSync(join(artifactsDir, filename), Buffer.from(base64, "base64"));
};

describe("generateBasicQrCodeProcessor", () => {
  it("should generate a QR code data URL for valid input (defaults)", async () => {
    const basicQrCode = await generateBasicQrCodeProcessor("Smooth Operator");
    expect(basicQrCode).toBeDefined();
    expect(typeof basicQrCode).toBe("string");
    expect(basicQrCode.startsWith("data:image/png;base64,")).toBe(true);
    savePng("basic-valid.png", basicQrCode);
  });

  it("should throw on empty string", async () => {
    const basicQrCode = generateBasicQrCodeProcessor("", {
      dotColor: "#000000",
      backgroundColor: "#ffffff",
    });
    expect(basicQrCode).rejects.toBeDefined();
  });

  it("should throw on whitespace-only string", async () => {
    const basicQrCode = generateBasicQrCodeProcessor("   \t\n", {
      dotColor: "#000000",
      backgroundColor: "#ffffff",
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
    const a = await generateBasicQrCodeProcessor(
      "An Encounter with `Robbers` asking `About You`",
      options,
    );
    const b = await generateBasicQrCodeProcessor(
      "Eve, The Apple of My Eye",
      options,
    );
    expect(a).not.toBe(b);
    savePng("basic-diff-A.png", a);
    savePng("basic-diff-B.png", b);
  });

  it("should generate a QR code data URL for valid input with transparent background", async () => {
    const basicQrCode = await generateBasicQrCodeProcessor(
      "Let down and hanging around.",
      {
        dotColor: "#ffa500",
      },
    );
    expect(basicQrCode).toBeDefined();
    expect(basicQrCode).toContain("data:image/png;base64,");
    savePng("basic-valid-transparent-background.png", basicQrCode);
  });

  it("should reject overly large text inputs", async () => {
    const big = "a".repeat(5000);
    const basicQrCode = generateBasicQrCodeProcessor(big);
    expect(basicQrCode).rejects.toBeDefined();
  });
});
