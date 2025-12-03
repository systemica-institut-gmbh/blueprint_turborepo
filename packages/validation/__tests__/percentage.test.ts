import { describe, expect, it } from "bun:test";

import {
  formatPercentDe,
  fraction0to1,
  percent0to100,
} from "../src/zod/percentage";

describe("percentage", () => {
  it("validates 0..100 and 0..1 ranges", () => {
    expect(percent0to100.parse("50.5")).toBeCloseTo(50.5);
    expect(() => percent0to100.parse("120")).toThrow();
    expect(fraction0to1.parse("0.505")).toBeCloseTo(0.505);
    expect(() => fraction0to1.parse("1.5")).toThrow();
  });

  it("formats percent using de-DE", () => {
    expect(formatPercentDe(33.333, 2)).toBe("33,33 %");
  });
});
