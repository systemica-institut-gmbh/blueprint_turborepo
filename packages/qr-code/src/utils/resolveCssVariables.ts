import { CONFIG } from "../configs/qrCode";

export function resolveCssVariables(
  value: string | undefined,
  cssVariables: Record<string, string> = CONFIG.cssVariables,
): string | undefined {
  if (!value) return value;
  const trimmed = value.trim();
  const varMatch = /^var\(([^)]+)\)$/.exec(trimmed);
  const key = varMatch
    ? varMatch[1]?.trim()
    : trimmed.startsWith("--")
      ? trimmed
      : undefined;
  if (key && key in cssVariables) {
    return cssVariables[key];
  }
  return trimmed;
}
