import { describe, expect, it } from "bun:test";

import { bool, optionalBool } from "../src/zod/boolean";

describe("boolean", () => {
  it("parses common truthy/falsy values", () => {
    expect(bool.parse(true)).toBe(true);
    expect(bool.parse(1)).toBe(true);
    expect(bool.parse("YES")).toBe(true);
    expect(bool.parse(false)).toBe(false);
    expect(bool.parse(0)).toBe(false);
    expect(bool.parse("no")).toBe(false);
  });

  it("optionalBool treats blank as undefined", () => {
    expect(optionalBool.parse("")).toBeUndefined();
    expect(optionalBool.parse(null)).toBeUndefined();
    expect(optionalBool.parse("true")).toBe(true);
  });
});
