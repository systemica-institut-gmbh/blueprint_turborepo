import { describe, it, expect } from "bun:test";
import {
  objectIdStr,
  optionalObjectIdStr,
  uuidStr,
  optionalUuidStr,
  anyIdStr,
  optionalAnyIdStr,
  isObjectIdString,
} from "../src/zod/id";

describe("id", () => {
  it("validates and normalizes ObjectId string", () => {
    expect(objectIdStr.parse("ABCDEF1234567890ABCDEF12")).toBe(
      "abcdef1234567890abcdef12",
    );
    expect(() => objectIdStr.parse("xyz")).toThrow();
  });

  it("optionalObjectIdStr and helpers", () => {
    expect(optionalObjectIdStr.parse("")).toBeUndefined();
    expect(isObjectIdString("abcdef1234567890abcdef12")).toBe(true);
  });

  it("uuid and unions", () => {
    const uuid = uuidStr.parse("123e4567-e89b-12d3-a456-426614174000");
    expect(uuid).toMatch(/-/);
    expect(anyIdStr.parse("abcdef1234567890abcdef12")).toBeTypeOf("string");
    expect(optionalUuidStr.parse("")).toBeUndefined();
    expect(optionalAnyIdStr.parse(null)).toBeUndefined();
  });

  it("rejects non-uuid strings", () => {
    expect(() => uuidStr.parse("not-a-uuid")).toThrow();
  });
});
