import { describe, it, expect } from "bun:test";
import {
  stableStringify,
  replaceCssVariables,
  validateAndResolvePath,
  getUtf8ByteLength,
  generateJobId,
  generateUniqueJobId,
  generateCipher,
  getNextCipherChar,
  createInitGuard,
  escapeHtml,
  loadConfig,
  CacheManager,
} from "../src";

describe("barrel export smoke test", () => {
  it("exports expected symbols and basic calls work", () => {
    expect(typeof stableStringify).toBe("function");
    expect(typeof replaceCssVariables).toBe("function");
    expect(typeof validateAndResolvePath).toBe("function");
    expect(typeof getUtf8ByteLength).toBe("function");
    expect(typeof generateJobId).toBe("function");
    expect(typeof generateUniqueJobId).toBe("function");
    expect(typeof generateCipher).toBe("function");
    expect(typeof getNextCipherChar).toBe("function");
    expect(typeof createInitGuard).toBe("function");
    expect(typeof escapeHtml).toBe("function");
    expect(typeof loadConfig).toBe("function");
    expect(typeof CacheManager).toBe("function");

    expect(stableStringify({ b: 2, a: 1 })).toBe('{"a":1,"b":2}');
    expect(getUtf8ByteLength("ok")).toBe(2);
  });
});


