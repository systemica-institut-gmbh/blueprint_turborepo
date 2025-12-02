import { describe, expect, it } from "bun:test";

import { postalCodeDach } from "../src/zod/postalCode";

describe("postalCode", () => {
  it("validates DACH formats and passes others", () => {
    expect(postalCodeDach("Deutschland").parse("10115")).toBe("10115");
    expect(() => postalCodeDach("Deutschland").parse("1011")).toThrow();
    expect(postalCodeDach("Schweiz").parse("8001")).toBe("8001");
    expect(postalCodeDach("USA").parse("12345-6789")).toBe("12345-6789");
  });
});
