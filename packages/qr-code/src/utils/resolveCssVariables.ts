import { CONFIG } from "../configs/qrCode";

export function resolveCssVariables(
  value: string | undefined,
): string | undefined {
  if (!value) return value;
  const trimmed = value.trim();
  const varMatch = /^var\(([^)]+)\)$/.exec(trimmed);
  const key = varMatch
    ? varMatch[1]?.trim()
    : trimmed.startsWith("--")
      ? trimmed
      : undefined;
  if (key && key in CONFIG.cssVariables) {
    return CONFIG.cssVariables[key as keyof typeof CONFIG.cssVariables];
  }
  return trimmed;
}
