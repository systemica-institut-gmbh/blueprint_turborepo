import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import {
  requireEnvStr,
  requireEnvNum,
  requireEnvBool,
  optionalEnvStr,
  optionalEnvNum,
} from "../../src";

const ORIGINAL_ENV = { ...process.env };

describe("env/requireEnv*", () => {
  beforeEach(() => {
    process.env = { ...ORIGINAL_ENV };
    delete process.env.ALPHA;
    delete process.env.NUMBER;
    delete process.env.FLAG;
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("requireEnvStr throws on missing/empty", () => {
    expect(() => requireEnvStr("ALPHA")).toThrow();
    process.env.ALPHA = "   ";
    expect(() => requireEnvStr("ALPHA")).toThrow();
  });

  it("requireEnvNum parses numbers; fallback works; invalid throws or falls back", () => {
    process.env.NUMBER = "42";
    expect(requireEnvNum("NUMBER")).toBe(42);
    delete process.env.NUMBER;
    expect(requireEnvNum("NUMBER", 7)).toBe(7);
    process.env.NUMBER = "not_a_number";
    expect(() => requireEnvNum("NUMBER")).toThrow();
    expect(requireEnvNum("NUMBER", 9)).toBe(9);
  });

  it("requireEnvBool parses true/false variants and returns fallback for unknown", () => {
    process.env.FLAG = "true";
    expect(requireEnvBool("FLAG")).toBe(true);
    process.env.FLAG = "1";
    expect(requireEnvBool("FLAG")).toBe(true);
    process.env.FLAG = "false";
    expect(requireEnvBool("FLAG")).toBe(false);
    process.env.FLAG = "0";
    expect(requireEnvBool("FLAG")).toBe(false);
    process.env.FLAG = "maybe";
    expect(requireEnvBool("FLAG", false)).toBe(false);
    delete process.env.FLAG;
    expect(requireEnvBool("FLAG", true)).toBe(true);
  });

  it("optionalEnvStr/Num return undefined when missing/invalid", () => {
    expect(optionalEnvStr("ALPHA")).toBeUndefined();
    process.env.ALPHA = "abc";
    expect(optionalEnvStr("ALPHA")).toBe("abc");
    expect(optionalEnvNum("NUMBER")).toBeUndefined();
    process.env.NUMBER = "123";
    expect(optionalEnvNum("NUMBER")).toBe(123);
    process.env.NUMBER = "NaN";
    expect(optionalEnvNum("NUMBER")).toBeUndefined();
  });
});


