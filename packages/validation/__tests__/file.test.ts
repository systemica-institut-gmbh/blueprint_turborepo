import { describe, expect, it } from "bun:test";

import { acceptFor, DEFAULT_POLICY } from "../src/zod/file";

// File API tests rely on browser File; we test helpers and policy wiring here.

describe("file", () => {
  it("acceptFor returns unique accept patterns for defaults", () => {
    const acc = acceptFor();
    for (const ext of DEFAULT_POLICY.allow) {
      expect(acc).toContain(`.${ext}`);
    }
  });
});
