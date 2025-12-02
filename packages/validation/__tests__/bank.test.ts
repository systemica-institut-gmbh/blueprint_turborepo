import { describe, expect, it } from "bun:test";

import { bankTransfer, bic, formatIBAN, iban } from "../src/zod/bank";

describe("bank", () => {
  it("validates IBAN and formats grouping", () => {
    const normalized = iban.parse("DE89 3704 0044 0532 0130 00");
    expect(normalized).toBe("DE89370400440532013000");
    expect(formatIBAN(normalized)).toBe("DE89 3704 0044 0532 0130 00");
  });

  it("rejects invalid IBAN", () => {
    expect(() => iban.parse("DE12345678901234567890")).toThrow();
  });

  it("validates BIC structure and length", () => {
    expect(bic.parse("DEUTDEFF")).toBe("DEUTDEFF");
    expect(() => bic.parse("DEUTDEF")).toThrow();
    expect(() => bic.parse("DEUTDEFFXXXX")).toThrow();
  });

  it("bankTransfer validates bic country matching IBAN when provided", () => {
    const schema = bankTransfer();
    expect(
      schema.parse({
        bank: "Bank AG",
        iban: "DE89370400440532013000",
        bic: "DEUTDEFF",
      }).iban,
    ).toBe("DE89370400440532013000");

    // mismatch country
    expect(() =>
      schema.parse({
        bank: "Bank AG",
        iban: "DE89370400440532013000",
        bic: "DEUTCHZZ",
      }),
    ).toThrow();
  });

  it("bankTransfer can require BIC", () => {
    const schema = bankTransfer({ requireBic: true });
    expect(() =>
      schema.parse({ bank: "Bank AG", iban: "DE89370400440532013000" }),
    ).toThrow();
  });
});
