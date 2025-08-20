import { describe, expect, it } from "vitest";
import logger from "@blueprint/shared/utils/logging/logger";
import { generateBasicQrCodeProcessor } from "../generateBasicQrCodeProcessor";

describe("generateBasicQrCode", () => {
  it("Should generate basic qrcode image", async () => {
    const imageUrl = await generateBasicQrCodeProcessor("hello world");

    console.log({ imageUrl });

    expect(imageUrl).toBeDefined();
  });
});
