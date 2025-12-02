import { describe, expect, it } from "bun:test";

import { optionalTimeHHMM, timeHHMM } from "../src/zod/time";

describe("time", () => {
  it("validates HH:MM 24h format", () => {
    expect(timeHHMM.parse("09:30")).toBe("09:30");
    expect(() => timeHHMM.parse("9:30")).toThrow();
  });

  it("optionalTimeHHMM treats blank as undefined", () => {
    expect(optionalTimeHHMM.parse("")).toBeUndefined();
  });
});
