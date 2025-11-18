import { describe, it, expect } from "bun:test";
import { generateJobId, generateUniqueJobId } from "../../src";

describe("worker/generateJobId", () => {
  it("creates id with queue:job:DD-MM-YYYY-HHMM format when suffix omitted", () => {
    const id = generateJobId("queue", "job");
    // Example: queue:job:31-12-2025-2359
    expect(id).toMatch(
      /^queue:job:\d{2}-\d{2}-\d{4}-\d{4}$/,
    );
  });

  it("respects explicit suffix", () => {
    const id = generateJobId("queue", "job", "custom");
    expect(id).toBe("queue:job:custom");
  });

  it("generateUniqueJobId includes numeric timestamp and is unique", async () => {
    const id1 = generateUniqueJobId("q", "j");
    await Bun.sleep(1);
    const id2 = generateUniqueJobId("q", "j");
    expect(id1).toMatch(/^q:j:\d+$/);
    expect(id2).toMatch(/^q:j:\d+$/);
    expect(id1).not.toBe(id2);
  });
});


