import { describe, expect, it } from "bun:test";
import { cssVarsToObject, getCSSVar } from "../src/utils/cssVarsToObject";
import { themeToCSSVariables } from "../src/css/variables";
import { defaultTheme } from "../src";

describe("css variable helpers", () => {
  it("converts CSS vars into JS friendly object", () => {
    const converted = cssVarsToObject({
      "--color-primary": "#000",
      "--spacing-md": "16px",
    });

    expect(converted.colorPrimary).toBe("#000");
    expect(converted.spacingMd).toBe("16px");
  });

  it("retrieves a CSS variable from a theme", () => {
    const vars = themeToCSSVariables({
      colors: { primary: "#000000" },
      typography: { "font-family": "Inter" },
      spacing: {},
      shadows: {},
      borders: { radius: { sm: "2px" }, width: { sm: "1px" } },
    } as any);
    const primary = getCSSVar(vars, "--colors-primary");
    expect(primary).toBe("#000000");
  });
});

