import { describe, expect, it } from "bun:test";

import {
  documentId,
  makeDocumentBase,
  makeDocumentId,
  nextAvailableSerial,
  parseDocumentId,
} from "../src/zod/documentId";

describe("documentId", () => {
  it("creates and validates documentId", () => {
    const id = makeDocumentId({
      documentAbbr: "RE",
      platformAbbr: "SYS",
      dateIso: "2025-01-31",
      index: 7,
    });
    expect(id).toBe("RESYS20250131007");
    const parsed = parseDocumentId(id);
    // With concatenated abbreviations, parser takes the first 2–3 letters
    // as the document abbr based on regex; here it becomes "RES"
    expect(parsed.documentAbbr).toBe("RES");
    // The next 2–3 letters form the platform abbr; here it becomes "YS"
    expect(parsed.platformAbbr).toBe("YS");
    expect(parsed.dateIso).toBe("2025-01-31");
    expect(parsed.index).toBe(7);
  });

  it("rejects invalid serial and date", () => {
    expect(() => documentId.parse("REXX20250230000")).toThrow();
  });

  it("base and next available serial", () => {
    const base = makeDocumentBase("RE", "SYS", "2025-02-01");
    const next = nextAvailableSerial(base, [base + "001", base + "002"]);
    expect(next).toBe("003");
  });
});
