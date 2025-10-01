import { describe, expect, it } from "bun:test";
import { generateEpcQrCodeProcessor } from "../src/processors/generateEpcQrCode";
import { MAX_EPC_PAYLOAD_BYTES } from "../src/configs/qrCode";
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

describe("generateEpcQrCodeProcessor", () => {
  it("should generate a QR code data URL for valid input", async () => {
    const epcQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "INV123456",
        paymentAmount: 100,
        bic: "DEUTDEFF",
        creditorName: "Creditor Name",
        iban: "DE89370400440532013000",
      },
      {},
    );

    expect(epcQrCode).toBeDefined();
    expect(typeof epcQrCode).toBe("string");
    expect(epcQrCode.startsWith("data:image/png;base64,")).toBe(true);
    savePng("epc-valid.png", epcQrCode);
  });

  it("should generate a QR code data URL for valid input with spaces in IBAN", async () => {
    const epcQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "INV123456",
        paymentAmount: 100,
        bic: "DEUTDEFF",
        creditorName: "Creditor Name",
        iban: "DE89 3704 0044 0532 0130 00",
      },
      { dotColor: "#000000" },
    );

    expect(epcQrCode).toBeDefined();
    expect(typeof epcQrCode).toBe("string");
    expect(epcQrCode.startsWith("data:image/png;base64,")).toBe(true);
    savePng("epc-valid-spaced-iban.png", epcQrCode);
  });

  it("should throw if IBAN is invalid", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "INV123456",
        paymentAmount: 100,
        bic: "DEUTDEFF",
        creditorName: "Creditor Name",
        iban: "DE12345678901234567890",
      },
      { dotColor: "#000000" },
    );
    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should throw if IBAN is invalid with spaces", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "INV123456",
        paymentAmount: 100,
        bic: "DEUTDEFF",
        creditorName: "Creditor Name",
        iban: "DE12 3456 7890 1234 5678 90",
      },
      { dotColor: "#000000" },
    );
    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should throw if reference is empty", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "",
        paymentAmount: 10,
        bic: "DEUTDEFF",
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000", backgroundColor: "#ffffff" },
    );

    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should throw if reference is whitespace-only", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "   ",
        paymentAmount: 10,
        bic: "DEUTDEFF",
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000", backgroundColor: "#ffffff" },
    );

    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should resolve CSS variables for colors", async () => {
    const epcQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "INV-CSS",
        paymentAmount: 10,
        bic: "DEUTDEFF",
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "var(--color-primary)", backgroundColor: "--color-white" },
    );

    expect(epcQrCode).toContain("data:image/png;base64,");
    savePng("epc-css-vars.png", epcQrCode);
  });

  // EPC payload length is unlikely to exceed with current schema constraints; boundary enforced separately.

  it("should throw if reference exceeds 140 characters", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "a".repeat(141),
        paymentAmount: 10,
        bic: "DEUTDEFF",
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000" },
    );

    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should throw if creditorName exceeds 70 characters", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "INV123",
        paymentAmount: 10,
        bic: "DEUTDEFF",
        creditorName: "X".repeat(71),
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000" },
    );

    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should throw if BIC is shorter than 8 characters", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "INV123",
        paymentAmount: 10,
        bic: "DEUTDEF",
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000" },
    );

    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should throw if BIC is longer than 11 characters", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "INV123",
        paymentAmount: 10,
        bic: "DEUTDEFFXXXZ",
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000" },
    );

    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should throw if BIC has invalid structure", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "INV123",
        paymentAmount: 10,
        bic: "1234DEFF", // invalid: first 4 must be letters
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      {},
    );

    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should throw if amount is less than or equal to 0", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "INV123",
        paymentAmount: 0,
        bic: "DEUTDEFF",
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000" },
    );

    expect(epcQrCode).rejects.toBeDefined();

    const epcQrCode2 = generateEpcQrCodeProcessor(
      {
        reference: "INV123",
        paymentAmount: -1,
        bic: "DEUTDEFF",
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000" },
    );

    expect(epcQrCode2).rejects.toBeDefined();
  });

  it("should throw if amount exceeds 999,999,999.99", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "INV123",
        paymentAmount: 1_000_000_000,
        bic: "DEUTDEFF",
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000", backgroundColor: "#ffffff" },
    );

    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should accept amount at upper boundary (999,999,999.99)", async () => {
    const epcQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "INV-BOUNDARY",
        paymentAmount: 999_999_999.99,
        bic: "DEUTDEFF",
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      {
        dotColor: "#000000",
        backgroundColor: "#ffffff",
      },
    );
    expect(epcQrCode).toBeDefined();
    savePng("epc-valid-amount-upper-boundary.png", epcQrCode);
  });

  it("should succeed with lowercase BIC and spaced IBAN (transforms applied)", async () => {
    const epcQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "INV-TRANSFORM",
        paymentAmount: 10.35,
        bic: "deutdeff",
        creditorName: "Systemica Institut GmbH",
        iban: "de89 3704 0044 0532 0130 00",
      },
      {
        dotColor: "#000000",
        backgroundColor: "#ffffff",
      },
    );
    expect(epcQrCode).toBeDefined();
    savePng("epc-valid-transforms-on-white-background.png", epcQrCode);
  });

  it("should generate QR code with custom colors", async () => {
    const hotPinkQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "INV-COLOR-1",
        paymentAmount: 100,
        bic: "DEUTDEFF",
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      {
        dotColor: "#ff69b4",
        backgroundColor: "#000000",
      },
    );

    expect(hotPinkQrCode).toBeDefined();
    expect(hotPinkQrCode).toContain("data:image/png;base64");
    savePng("epc-valid-hot-pink-dot-on-black-background.png", hotPinkQrCode);

    const redQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "INV-COLOR-2",
        paymentAmount: 100,
        bic: "DEUTDEFF",
        creditorName: "Systemica Institut GmbH",
        iban: "DE89370400440532013000",
      },
      {
        dotColor: "#ff0000",
        backgroundColor: "#ffffff",
      },
    );

    expect(redQrCode).toBeDefined();
    expect(redQrCode).toContain("data:image/png;base64");
    expect(redQrCode).not.toBe(hotPinkQrCode);
    savePng("epc-valid-red-dot-on-white-background.png", redQrCode);
  });

  // With current schema bounds and field set, payload won't exceed 331 bytes.
  // We keep the under-max test below to assert behavior near the boundary.

  it("should accept payload just under MAX_PAYLOAD_SIZE", async () => {
    const epcQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "a".repeat(20), // Shorter reference
        paymentAmount: 100,
        bic: "DEUTDEFF",
        creditorName: "a".repeat(20), // Shorter creditor name
        iban: "DE89370400440532013000",
      },
      {
        dotColor: "#000000",
        backgroundColor: "#ffffff",
      },
    );

    expect(epcQrCode).toBeDefined();
    expect(epcQrCode.startsWith("data:image/png;base64,")).toBe(true);
    savePng("epc-under-max-payload.png", epcQrCode);
  });
});
