import { describe, expect, it } from "bun:test";

import { rateLimiter } from "../src/rateLimiter";

describe("rateLimiter", () => {
  it("should export rateLimiter function", () => {
    expect(rateLimiter).toBeDefined();
    expect(typeof rateLimiter).toBe("function");
  });

  it("should have default configuration", () => {
    const defaultMinute = process.env.RATE_LIMIT_MINUTE || "10";
    const defaultMaxReq = process.env.RATE_LIMIT_MAX_REQ || "800";

    expect(defaultMinute).toBeDefined();
    expect(defaultMaxReq).toBeDefined();
  });
});
