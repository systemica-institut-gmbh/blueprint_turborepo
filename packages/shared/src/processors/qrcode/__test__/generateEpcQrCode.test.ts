import { describe, expect, it } from "vitest";
import logger from "@blueprint/shared/utils/logging/logger";
import { generateEpcQrCodeProcessor } from "../generateEpcQrCodeProcessor";

describe("generateBasicQrCode", () => {
  it("Should generate basic qrcode image", async () => {
    const imageUrl = await generateEpcQrCodeProcessor({
      invoiceNumber: "INV123456",
      paymentAmount: 100,
      BIC: "BIC123456",
      CreditorName: "Creditor Name",
      IBAN: "IBAN123456",
    });

    console.log({ imageUrl });

    expect(imageUrl).toBeDefined();
  });
});
