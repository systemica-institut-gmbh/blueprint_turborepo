import { toDataURL } from "qrcode";
import type { GenerateQRCodeOptions } from "../configs/qrCode";
import { qrCodeDefaults, MAX_TEXT_BYTES } from "../configs/qrCode";
import { utf8Size } from "../utils/getUtf8ByteLength";
import { resolveCssVariables } from "../utils/resolveCssVariables";
import { getCSSVariables, type Theme } from "@repo/design-system";

export const generateQrCodeProcessor = async (
  text: string,
  options: Partial<GenerateQRCodeOptions> = {},
  theme?: Theme,
): Promise<string> => {
  try {
    if (!text.trim())
      throw new Error("Text must be a non-empty string for QR code");

    const size = utf8Size(text);
    if (size > MAX_TEXT_BYTES) {
      throw new Error(
        `Text too large for QR code (max ${MAX_TEXT_BYTES} bytes, got ${size})`,
      );
    }

    const baseVars = theme ? getCSSVariables(theme) : undefined;
    const qrAliases = baseVars
      ? {
          ...baseVars,
          "--color-primary": baseVars["--primary-color"],
          "--color-white": baseVars["--white-color"],
          "--color-dark-gray":
            baseVars["--dark-text-color"] ??
            baseVars["--text-color-primary"] ??
            "#000000",
        }
      : undefined;

    const merged: GenerateQRCodeOptions = {
      ...qrCodeDefaults,
      ...options,
      backgroundColor: resolveCssVariables(
        options.backgroundColor ?? qrCodeDefaults.backgroundColor,
        qrAliases,
      ),
      dotColor: resolveCssVariables(
        options.dotColor ?? qrCodeDefaults.dotColor,
        qrAliases,
      ),
    };

    const { backgroundColor, dotColor, ...rest } = merged;

    return await toDataURL(text, {
      ...rest,
      color: { dark: dotColor, light: backgroundColor },
    });
  } catch (error) {
    throw new Error("QR code generation failed", { cause: error as Error });
  }
};
