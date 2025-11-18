import { describe, it, expect } from "bun:test";
import { generateCipher, getNextCipherChar } from "../../src";

describe("security/generateCipher & getNextCipherChar", () => {
  it("generateCipher builds code from name and dob", () => {
    const code = generateCipher("John", "Doe", "1990-01-15");
    expect(code).toBe("JODO150190");
  });

  it("getNextCipherChar returns A for empty and increments max char", () => {
    expect(getNextCipherChar([])).toBe("A");
    expect(getNextCipherChar(["BASEA", "BASEC"])).toBe("D");
    const afterZ = String.fromCharCode("Z".charCodeAt(0) + 1);
    expect(getNextCipherChar(["BASEZ"])).toBe(afterZ);
  });
});


