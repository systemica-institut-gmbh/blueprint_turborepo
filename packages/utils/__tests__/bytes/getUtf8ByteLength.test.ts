import { describe, expect, it } from "bun:test";

import { getUtf8ByteLength } from "../../src";

describe("bytes/getUtf8ByteLength", () => {
  it("calculates UTF-8 byte length for strings", () => {
    expect(getUtf8ByteLength("")).toBe(0);
    expect(getUtf8ByteLength("abc")).toBe(3);
    expect(getUtf8ByteLength("✓")).toBe(3);
    expect(getUtf8ByteLength("äöü")).toBe(6);
    expect(getUtf8ByteLength("😀")).toBe(4);
  });

  it("returns byteLength for Uint8Array", () => {
    const arr = new Uint8Array([1, 2, 3, 4]);
    expect(getUtf8ByteLength(arr)).toBe(4);
  });

  it("stringifies objects and arrays deterministically", () => {
    expect(getUtf8ByteLength({ b: 2, a: 1 })).toBe(
      new TextEncoder().encode('{"a":1,"b":2}').length,
    );
    expect(getUtf8ByteLength([1, 2, "x"])).toBe(
      new TextEncoder().encode('[1,2,"x"]').length,
    );
  });
});
