import { describe, expect, it } from "bun:test";
import { z } from "zod";

import {
  emptyToUndef,
  nonEmptyString,
  optionalNonEmptyString,
  stringOrStringArray,
  trimmedString,
} from "../src/zod/string";

describe("string", () => {
  it("trims and enforces non-empty when required", () => {
    expect(trimmedString.parse("  hi ")).toBe("hi");
    expect(() => nonEmptyString.parse("")).toThrow();
  });

  it("optionalNonEmptyString converts blanks to undefined", () => {
    expect(optionalNonEmptyString.parse("")).toBeUndefined();
  });

  it("stringOrStringArray normalizes and dedupes", () => {
    expect(stringOrStringArray.parse("a")).toEqual(["a"]);
    expect(stringOrStringArray.parse([" a ", "", "a", "b"]).length).toBe(2);
  });

  it("emptyToUndef wrapper", () => {
    const optionalEmail = emptyToUndef(z.email());
    expect(optionalEmail.parse("")).toBeUndefined();
    expect(() => optionalEmail.parse("not-email")).toThrow();
  });
});
