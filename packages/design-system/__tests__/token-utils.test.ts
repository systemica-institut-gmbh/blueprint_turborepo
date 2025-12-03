import { describe, expect, it } from "bun:test";
import { getColor, getTypography, getSpacing } from "../src/utils/tokenUtils";
import { spacing } from "../src/tokens/spacing";

describe("token utils", () => {
  it("resolves nested color paths", () => {
    expect(getColor("primary.500")).toBeDefined();
    expect(getColor("neutral.50")).toBeDefined();
    expect(getColor("unknown.path")).toBeUndefined();
  });

  it("returns typography values", () => {
    expect(getTypography("fontSize", "xl")).toBe("1.25rem");
    expect(getTypography("fontWeight", "bold")).toBe("700");
    expect(getTypography("fontSize", "missing")).toBeUndefined();
  });

  it("returns spacing scale values", () => {
    expect(getSpacing(4 as keyof typeof spacing)).toBe("1rem");
  });
});

