import { describe, expect, it } from "bun:test";

import { pagination } from "../src/zod/pagination";

describe("pagination", () => {
  it("applies defaults and validates limits", () => {
    const p = pagination();
    const out = p.parse({});
    expect(out.limit).toBe(20);
    expect(out.offset).toBe(0);
    expect(() => p.parse({ limit: 0 })).toThrow();
  });

  it("validates allowed sort fields when provided", () => {
    const p = pagination({ allowedSort: ["createdAt", "name"] });
    expect(p.parse({ sort: "-createdAt" }).sort).toBe("-createdAt");
    expect(() => p.parse({ sort: "invalid" })).toThrow();
  });
});
