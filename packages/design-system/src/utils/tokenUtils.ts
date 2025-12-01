import { colors } from "../tokens/colors";
import { typography } from "../tokens/typography";
import { spacing } from "../tokens/spacing";

/**
 * Get color value by path (e.g., "primary.500" or "neutral.100")
 */
export function getColor(path: string): string | undefined {
  const keys = path.split(".");
  let current: any = colors;

  for (const key of keys) {
    if (current && typeof current === "object" && key in current) {
      current = current[key];
    } else {
      return undefined;
    }
  }

  return typeof current === "string" ? current : undefined;
}

/**
 * Get typography value by path
 */
export function getTypography(
  category: keyof typeof typography,
  key: string,
): string | undefined {
  const categoryObj = typography[category];
  return categoryObj && typeof categoryObj === "object" && key in categoryObj
    ? (categoryObj as any)[key]
    : undefined;
}

/**
 * Get spacing value by key
 */
export function getSpacing(key: keyof typeof spacing): string {
  return spacing[key];
}
