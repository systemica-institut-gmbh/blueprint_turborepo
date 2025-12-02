import { describe, expect, it } from "bun:test";

import {
  addDays,
  addYears,
  ageAtLeast,
  ageAtMost,
  ageBetween,
  date,
  dateDmy,
  dateRange,
  dateStrict,
  formatIsoToDmy,
  max,
  min,
  notFuture,
  notPast,
  optionalDate,
  optionalDateDmy,
  todayIso,
  withinDaysFromToday,
} from "../src/zod/date";

describe("date", () => {
  it("parses ISO and DMY to ISO", () => {
    expect(date.parse("2024-02-29")).toBe("2024-02-29");
    expect(date.parse("29.02.2024")).toBe("2024-02-29");
    expect(() => date.parse("31.02.2024")).toThrow();
  });

  it("optionalDate handles blanks", () => {
    expect(optionalDate.parse("")).toBeUndefined();
  });

  it("dateStrict enforces ISO only", () => {
    expect(dateStrict.parse("2024-12-01")).toBe("2024-12-01");
    expect(() => dateStrict.parse("01.12.2024")).toThrow();
  });

  it("dateRange validates ordering", () => {
    expect(
      dateRange.parse({ startDate: "2024-01-01", endDate: "2024-01-02" })
        .endDate,
    ).toBe("2024-01-02");
    expect(() =>
      dateRange.parse({ startDate: "2024-01-02", endDate: "2024-01-01" }),
    ).toThrow();
  });

  it("format and add helpers", () => {
    expect(formatIsoToDmy("2024-12-31")).toBe("31.12.2024");
    expect(addDays("2024-12-31", 1)).toBe("2025-01-01");
    expect(addYears("2020-02-29", 4)).toBe("2024-02-29");
  });

  it("constraint factories", () => {
    const t = todayIso();
    expect(() => notPast().parse(addDays(t, -1))).toThrow();
    expect(() => notFuture().parse(addDays(t, +1))).toThrow();
    expect(() => min(addDays(t, 1)).parse(t)).toThrow();
    expect(() => max(addDays(t, -1)).parse(t)).toThrow();
    expect(() => ageAtLeast(18).parse(addYears(t, -10))).toThrow();
    expect(() => ageAtMost(18).parse(addYears(t, -30))).toThrow();
    expect(() => ageBetween(18, 30).parse(addYears(t, -40))).toThrow();
    expect(() => withinDaysFromToday({ min: 1 }).parse(t)).toThrow();
  });

  it("display-prepped variants", () => {
    expect(dateDmy.parse("2024-04-05")).toBe("05.04.2024");
    expect(optionalDateDmy.parse("")).toBeUndefined();
  });
});
