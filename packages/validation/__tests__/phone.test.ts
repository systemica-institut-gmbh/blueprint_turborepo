import { describe, expect, it } from "bun:test";

import { optionalPhone, phone } from "../src/zod/phone";

describe("phone", () => {
  it("normalizes input and validates E.164", () => {
    expect(phone.parse("0049 (0) 123 456 789")).toBe("+490123456789");
    expect(() => phone.parse("+012345")).toThrow();
  });

  it("optionalPhone treats blank as undefined", () => {
    expect(optionalPhone.parse("")).toBeUndefined();
  });
});
