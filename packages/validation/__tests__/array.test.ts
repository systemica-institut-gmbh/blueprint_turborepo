import { describe, expect, it } from "bun:test";
import { z } from "zod";

import { asArray, asNonEmptyArray } from "../src/zod/array";

describe("array", () => {
  it("asArray wraps single items and preserves arrays", () => {
    const schema = asArray(z.string());
    expect(schema.parse("a")).toEqual(["a"]);
    expect(schema.parse(["a", "b"]).length).toBe(2);
  });

  it("asNonEmptyArray rejects empty array and accepts single value", () => {
    const schema = asNonEmptyArray(z.number());
    expect(schema.parse(1)).toEqual([1]);
    expect(() => schema.parse([])).toThrow();
  });
});
