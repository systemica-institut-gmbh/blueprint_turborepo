import { describe, it, expect } from "bun:test";
import { stableStringify } from "../../src";

describe("json/stableStringify", () => {
  it("orders object keys deterministically", () => {
    const input = { b: 2, a: 1, c: 3 };
    const result = stableStringify(input);
    expect(result).toBe('{"a":1,"b":2,"c":3}');
  });

  it("handles nested objects and arrays", () => {
    const input = { z: [3, { b: 2, a: 1 }], a: { y: 2, x: 1 } };
    const result = stableStringify(input);
    expect(result).toBe('{"a":{"x":1,"y":2},"z":[3,{"a":1,"b":2}]}');
  });

  it("handles primitives and null", () => {
    expect(stableStringify(null)).toBe("null");
    expect(stableStringify(5)).toBe("5");
    expect(stableStringify("hi")).toBe('"hi"');
    expect(stableStringify(true)).toBe("true");
  });
});


