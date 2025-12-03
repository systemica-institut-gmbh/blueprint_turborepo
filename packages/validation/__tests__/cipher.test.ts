import { describe, expect, it } from "bun:test";

import {
  appendIndex,
  cipher,
  makeCipherIso,
  makeCipherWithIndexIso,
  nextAvailableIndex,
  parseCipher,
} from "../src/zod/cipher";

describe("cipher", () => {
  it("generates and parses cipher without index", () => {
    const base = makeCipherIso({
      kind: "U",
      firstName: "Álvaro",
      lastName: "Größe",
      birthIso: "1990-12-05",
    });
    // Größ→ G (Eszett to SS, but first letter from lastName is G); Álvaro → A
    expect(base).toBe("GA051290U");
    const parsed = parseCipher(base);
    expect(parsed.initials).toBe("GA");
    expect(parsed.birthIso).toBe("1990-12-05");
    expect(parsed.kind).toBe("U");
  });

  it("appends 3-digit index and validates range", () => {
    const withIdx = appendIndex("AB010199C", 7);
    expect(withIdx).toBe("AB010199C007");
    expect(() => appendIndex("AB010199C", 0)).toThrow();
  });

  it("finds next available index", () => {
    const next = nextAvailableIndex("AB010199U", [
      "AB010199U001",
      "AB010199U002",
    ]);
    expect(next).toBe(3);
  });

  it("accepts cipher with index and rejects invalid date", () => {
    expect(cipher.parse("AB010199U001")).toBe("AB010199U001");
    // 31/02/99 is transformed to invalid ISO; our parser checks exact calendar date
    expect(() => cipher.parse("AB310299U001")).toThrow();
  });

  it("makeCipherWithIndexIso convenience", () => {
    const id = makeCipherWithIndexIso({
      kind: "C",
      firstName: "Élodie",
      lastName: "Ångström",
      birthIso: "2001-01-02",
      index: 12,
    });
    // Å→A, É→E
    expect(id).toBe("AE020101C012");
  });
});
