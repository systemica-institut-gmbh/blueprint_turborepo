import { describe, expect, it } from "bun:test";

import {
  currencyCode,
  money,
  moneyDecimal,
  moneyInteger,
  moneyIntegerSchema,
  moneyRounded,
} from "../src/zod/currency";

describe("currency", () => {
  it("parses locale-aware decimals and rounds (accepts up to 2 decimals)", () => {
    expect(money.parse("1,234.56")).toBeCloseTo(1234.56);
    // moneyRounded validates at most 2 fraction digits, then applies rounding
    expect(moneyRounded.parse("1234.56")).toBe(1234.56);
  });

  it("validates integer amounts", () => {
    expect(moneyIntegerSchema.parse("1000")).toBe(1000);
    expect(() => moneyIntegerSchema.parse("12,5")).toThrow();
  });

  it("validates ISO currency code", () => {
    expect(currencyCode.parse("eur")).toBe("EUR");
    expect(() => currencyCode.parse("EURO")).toThrow();
  });

  it("formats money values (German locale)", () => {
    expect(moneyDecimal(1234.56)).toBe("1.234,56");
    expect(moneyInteger(1234, "eur")).toBe("1.234 EUR");
  });
});
