import { describe, expect, it } from "bun:test";
import { generateQrCodeProcessor } from "../src/processors/generateQrCode";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { MAX_TEXT_BYTES } from "../src/configs/qrCode";

const artifactsDir = join(import.meta.dir, "artifacts");
const ensureArtifactsDir = () => {
  if (!existsSync(artifactsDir)) mkdirSync(artifactsDir, { recursive: true });
};
const savePng = (filename: string, dataUrl: string) => {
  ensureArtifactsDir();
  const base64 = dataUrl.split(",")[1] ?? "";
  writeFileSync(join(artifactsDir, filename), Buffer.from(base64, "base64"));
};

describe("generateQrCodeProcessor", () => {
  it("should generate a QR code data URL for valid input (defaults)", async () => {
    const qrCode = await generateQrCodeProcessor("Smooth Operator");
    expect(qrCode).toBeDefined();
    expect(typeof qrCode).toBe("string");
    expect(qrCode.startsWith("data:image/png;base64,")).toBe(true);
    savePng("qr-valid.png", qrCode);
  });

  it("should throw on empty string", async () => {
    const qrCode = generateQrCodeProcessor("", {
      dotColor: "#000000",
      backgroundColor: "#ffffff",
    });
    expect(qrCode).rejects.toBeDefined();
  });

  it("should throw on whitespace-only string", async () => {
    const qrCode = generateQrCodeProcessor("   \t\n", {
      dotColor: "#000000",
      backgroundColor: "#ffffff",
    });
    expect(qrCode).rejects.toBeDefined();
  });

  it("should generate different URLs for different texts (same options)", async () => {
    const options = {
      dotColor: "#000000",
      backgroundColor: "#ffffff",
      margin: 4,
      errorCorrectionLevel: "M" as const,
      width: 300,
    };
    const a = await generateQrCodeProcessor(
      "An Encounter with `Robbers` asking `About You`",
      options,
    );
    const b = await generateQrCodeProcessor(
      "Eve, The Apple of My Eye",
      options,
    );
    expect(a).not.toBe(b);
    savePng("qr-diff-A.png", a);
    savePng("qr-diff-B.png", b);
  });

  it("should generate a QR code data URL for valid input with transparent background", async () => {
    const qrCode = await generateQrCodeProcessor(
      "Let down and hanging around.",
      {
        dotColor: "#ffa500",
      },
    );
    expect(qrCode).toBeDefined();
    expect(qrCode).toContain("data:image/png;base64,");
    savePng("qr-valid-transparent-background.png", qrCode);
  });

  it("should reject overly large text inputs", async () => {
    const big = "a".repeat(5000);
    const qrCode = generateQrCodeProcessor(big);
    expect(qrCode).rejects.toBeDefined();
  });

  it("should accept text exactly at MAX_TEXT_BYTES", async () => {
    const text = "a".repeat(MAX_TEXT_BYTES);
    const qrCode = await generateQrCodeProcessor(text);
    expect(qrCode).toContain("data:image/png;base64,");
    savePng("qr-max-bytes.png", qrCode);
  });

  it("should reject text exceeding MAX_TEXT_BYTES by 1", async () => {
    const text = "a".repeat(MAX_TEXT_BYTES + 1);
    const qrCode = generateQrCodeProcessor(text);
    expect(qrCode).rejects.toBeDefined();
  });

  it("should resolve CSS variables for colors", async () => {
    const qrCode = await generateQrCodeProcessor("CSS Vars", {
      dotColor: "var(--color-primary)",
      backgroundColor: "--color-white",
    });
    expect(qrCode).toContain("data:image/png;base64,");
    savePng("qr-css-vars.png", qrCode);
  });

  it("should produce different outputs when options differ", async () => {
    const a = await generateQrCodeProcessor("Same text", { width: 200 });
    const b = await generateQrCodeProcessor("Same text", { width: 300 });
    expect(a).not.toBe(b);
    savePng("qr-width-200.png", a);
    savePng("qr-width-300.png", b);
  });
});


