import { CONFIG } from "../configs/qrCode";

export function resolveCssVariables(
  value: string | undefined,
  cssVariables?: Record<string, string | undefined>,
): string | undefined {
  if (!value) return value;
  const trimmed = value.trim();
  const varMatch = /^var\(([^)]+)\)$/.exec(trimmed);
  const key = varMatch
    ? varMatch[1]?.trim()
    : trimmed.startsWith("--")
      ? trimmed
      : undefined;
  if (key) {
    const fromProvided = cssVariables?.[key];
    if (typeof fromProvided === "string") return fromProvided;
    const fromDefaults = (CONFIG.cssVariables as Record<string, string>)[key];
    if (typeof fromDefaults === "string") return fromDefaults;
  }
  return trimmed;
}
