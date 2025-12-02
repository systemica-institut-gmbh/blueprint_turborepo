import { describe, expect, it } from "bun:test";
import {
  colors,
  typography,
  spacing,
  shadows,
  borders,
  defaultTheme,
  darkTheme,
} from "../src";

describe("design tokens", () => {
  it("exposes color palette entries", () => {
    expect(colors.primary).toBeDefined();
    expect(colors.neutral?.["100"]).toBeDefined();
  });

  it("provides typography scales", () => {
    expect(typography.fontSize.xl).toBeDefined();
    expect(typography.fontWeight.bold).toBeDefined();
  });

  it("exports spacing, shadows, and borders", () => {
    expect(spacing[4]).toBeDefined();
    expect(shadows.md).toBeDefined();
    expect(borders.radius?.md).toBeDefined();
  });

  it("includes default and dark themes", () => {
    expect(defaultTheme.colors.primary).toBeDefined();
    expect(darkTheme.colors.primary).toBeDefined();
  });
});

