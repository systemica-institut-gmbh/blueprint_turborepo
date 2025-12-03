import { describe, expect, it } from "bun:test";

import {
  decimal,
  formatDecimalDe,
  formatIntegerDe,
  integer,
  nonNegativeInteger,
  positiveInteger,
} from "../src/zod/number";

describe("number", () => {
  it("decimal parses various locales and enforces fraction digits", () => {
    const dec2 = decimal(2);
    expect(dec2.parse("1,234.56")).toBeCloseTo(1234.56);
    expect(dec2.parse("1.234,56")).toBeCloseTo(1234.56);
    expect(() => dec2.parse("1.234,567")).toThrow();
  });

  it("integer parses grouped and rejects decimals", () => {
    expect(integer.parse("1,000")).toBe(1000);
    expect(integer.parse("1.000")).toBe(1000);
    expect(() => integer.parse("12,50")).toThrow();
  });

  it("nonNegative and positive constraints", () => {
    expect(nonNegativeInteger.parse("0")).toBe(0);
    expect(() => positiveInteger.parse("0")).toThrow();
  });

  it("format helpers (de-DE)", () => {
    expect(formatDecimalDe(1234.5, 3)).toBe("1.234,500");
    expect(formatIntegerDe(1000000)).toBe("1.000.000");
  });
});
