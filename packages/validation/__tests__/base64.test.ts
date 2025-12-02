import { describe, expect, it } from "bun:test";

import {
  base64,
  base64File,
  base64Image,
  base64Url,
  optionalBase64,
} from "../src/zod/base64";

describe("base64", () => {
  it("accepts valid base64 and rejects invalid", () => {
    expect(base64.parse("SGVsbG8gV29ybGQ=")).toBe("SGVsbG8gV29ybGQ=");
    expect(() => base64.parse("invalid!")).toThrow();
  });

  it("accepts valid base64url and rejects invalid", () => {
    expect(base64Url.parse("SGVsbG8gV29ybGQ")).toBe("SGVsbG8gV29ybGQ");
    expect(() => base64Url.parse("abc+/")).toThrow();
  });

  it("optionalBase64 treats blank as undefined", () => {
    expect(optionalBase64.parse("")).toBeUndefined();
    expect(optionalBase64.parse("SGVsbG8gV29ybGQ=")).toBe("SGVsbG8gV29ybGQ=");
  });

  it("validates data URI images", () => {
    const png =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==";
    expect(base64Image.parse(png)).toBe(png);
    expect(() => base64Image.parse("invalid-data-uri")).toThrow();
  });

  it("validates data URI files", () => {
    const txt = "data:text/plain;base64,SGVsbG8gV29ybGQ=";
    expect(base64File.parse(txt)).toBe(txt);
    expect(() => base64File.parse("not-a-data-uri")).toThrow();
  });
});
