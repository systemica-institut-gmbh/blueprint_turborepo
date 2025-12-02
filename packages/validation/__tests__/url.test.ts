import { describe, expect, it } from "bun:test";

import { optionalUrl, url } from "../src/zod/url";

describe("url", () => {
  it("normalizes and validates http/https", () => {
    expect(url.parse("example.com")).toMatch(/^https:\/\/example\.com\//);
    expect(url.parse("http://Example.COM/path")).toBe(
      "http://example.com/path",
    );
    expect(() => url.parse("ftp://example.com")).toThrow();
  });

  it("rejects invalid hostnames and accepts punycode", () => {
    expect(() => url.parse("://missing")).toThrow();
    expect(url.parse("xn--mnchen-3ya.de")).toMatch(
      /https:\/\/xn--mnchen-3ya\.de\//,
    );
  });

  it("optionalUrl treats blank as undefined", () => {
    expect(optionalUrl.parse("")).toBeUndefined();
  });
});
