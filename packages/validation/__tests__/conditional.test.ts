import { describe, expect, it } from "bun:test";
import { z } from "zod";

import {
  requireAtLeastOne,
  requireExactlyOne,
  requireTogether,
} from "../src/zod/conditional";

describe("conditional", () => {
  const base = z.object({
    a: z.string().optional(),
    b: z.string().optional(),
    c: z.string().optional(),
  });

  it("requireAtLeastOne", () => {
    const s = requireAtLeastOne(base, ["a", "b"]);
    expect(() => s.parse({})).toThrow();
    expect(s.parse({ a: "x" }).a).toBe("x");
  });

  it("requireExactlyOne", () => {
    const s = requireExactlyOne(base, ["a", "b"]);
    expect(() => s.parse({})).toThrow();
    expect(() => s.parse({ a: "x", b: "y" })).toThrow();
    expect(s.parse({ a: "x" }).a).toBe("x");
  });

  it("requireTogether", () => {
    const s = requireTogether(base, ["a", "b"]);
    expect(() => s.parse({ a: "x" })).toThrow();
    expect(s.parse({ a: "x", b: "y" }).b).toBe("y");
  });
});
