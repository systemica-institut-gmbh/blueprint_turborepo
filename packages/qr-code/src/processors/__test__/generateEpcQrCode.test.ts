import { describe, expect, it } from "bun:test";
import { generateEpcQrCodeProcessor } from "../generateEpcQrCode";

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
      { dotColor: "#000000", backgroundColor: "#ffffff" },
    );

    expect(epcQrCode).toBeDefined();
    expect(typeof epcQrCode).toBe("string");
    expect(epcQrCode.startsWith("data:image/png;base64,")).toBe(true);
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
      { dotColor: "#000000", backgroundColor: "#ffffff" },
    );

    expect(epcQrCode).toBeDefined();
    expect(typeof epcQrCode).toBe("string");
    expect(epcQrCode.startsWith("data:image/png;base64,")).toBe(true);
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
      { dotColor: "#000000", backgroundColor: "#ffffff" },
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
      { dotColor: "#000000", backgroundColor: "#ffffff" },
    );
    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should throw if reference is empty", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "",
        paymentAmount: 10,
        bic: "DEUTDEFF",
        creditorName: "ACME GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000" },
    );

    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should throw if reference exceeds 140 characters", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "a".repeat(141),
        paymentAmount: 10,
        bic: "DEUTDEFF",
        creditorName: "ACME GmbH",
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
        creditorName: "ACME GmbH",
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
        creditorName: "ACME GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000" },
    );

    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should throw if amount is less than or equal to 0", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "INV123",
        paymentAmount: 0,
        bic: "DEUTDEFF",
        creditorName: "ACME GmbH",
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
        creditorName: "ACME GmbH",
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
        creditorName: "ACME GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000" },
    );

    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should accept amount at upper boundary (999,999,999.99)", async () => {
    const epcQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "INV-BOUNDARY",
        paymentAmount: 999_999_999.99,
        bic: "DEUTDEFF",
        creditorName: "ACME GmbH",
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000" },
    );
    expect(epcQrCode).toBeDefined();
  });

  it("should succeed with lowercase BIC and spaced IBAN (transforms applied)", async () => {
    const epcQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "INV-TRANSFORM",
        paymentAmount: 10.345, // will be rounded to 10.35
        bic: "deutdeff",
        creditorName: "ACME GmbH",
        iban: "de89 3704 0044 0532 0130 00",
      },
      { dotColor: "#000000" },
    );
    expect(epcQrCode).toBeDefined();
  });

  it("should generate QR code with custom colors", async () => {
    const blackQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "INV-COLOR-1",
        paymentAmount: 100,
        bic: "DEUTDEFF",
        creditorName: "ACME GmbH",
        iban: "DE89370400440532013000",
      },
      {
        dotColor: "#000000",
        backgroundColor: "#ffffff",
      },
    );

    expect(blackQrCode).toBeDefined();
    expect(blackQrCode).toContain("data:image/png;base64");

    const whiteQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "INV-COLOR-2",
        paymentAmount: 100,
        bic: "DEUTDEFF",
        creditorName: "ACME GmbH",
        iban: "DE89370400440532013000",
      },
      {
        dotColor: "#ffffff",
        backgroundColor: "#000000",
      },
    );

    expect(whiteQrCode).toBeDefined();
    expect(whiteQrCode).toContain("data:image/png;base64");
    expect(whiteQrCode).not.toBe(blackQrCode);
  });
  it("should throw if total payload size exceeds MAX_PAYLOAD_SIZE", async () => {
    const epcQrCode = generateEpcQrCodeProcessor(
      {
        reference: "a".repeat(140), // Max reference length
        paymentAmount: 999999999.99, // Max amount
        bic: "DEUTDEFFXXX", // Max BIC length
        creditorName: "a".repeat(70), // Max creditor name length
        iban: "DE89370400440532013000".repeat(10), // Standard IBAN length
      },
      { dotColor: "#000000" },
    );

    expect(epcQrCode).rejects.toBeDefined();
  });

  it("should accept payload just under MAX_PAYLOAD_SIZE", async () => {
    const epcQrCode = await generateEpcQrCodeProcessor(
      {
        reference: "a".repeat(20), // Shorter reference
        paymentAmount: 100,
        bic: "DEUTDEFF",
        creditorName: "a".repeat(20), // Shorter creditor name
        iban: "DE89370400440532013000",
      },
      { dotColor: "#000000" },
    );

    expect(epcQrCode).toBeDefined();
    expect(epcQrCode.startsWith("data:image/png;base64,")).toBe(true);
  });
});
