import { describe, expect, it } from "bun:test";

import { email, optionalEmail } from "../src/zod/email";

describe("email", () => {
  it("normalizes and validates email", () => {
    expect(email.parse(" User@Example.COM ")).toBe("user@example.com");
    expect(() => email.parse("invalid")).toThrow();
  });

  it("handles IDN domain via punycode", () => {
    const out = email.parse("test@münchen.de");
    expect(out).toMatch(/@xn--/);
  });

  it("optionalEmail treats blanks as undefined", () => {
    expect(optionalEmail.parse("")).toBeUndefined();
  });

  it("rejects emails exceeding 254 chars", () => {
    const base = "user@ex.com";
    expect(email.parse(base)).toBe("user@ex.com");
    const localLen = 255 - "@ex.com".length; // 255 total, should fail
    const tooLong = `${"a".repeat(localLen)}@ex.com`;
    expect(() => email.parse(tooLong)).toThrow();
  });
});
