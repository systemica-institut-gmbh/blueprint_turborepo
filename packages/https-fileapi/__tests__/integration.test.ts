import { describe, it, expect } from "bun:test";
import "./setup";
import { getFeatures } from "../src/processors/getFeatures";
import { checkHealth } from "../src/configs/fileapi";

describe("integration: https-fileapi with real server", () => {
  it("should connect to the fileapi server, get health", async () => {
    const health = await checkHealth();

    expect(health).toHaveProperty("status");
    expect(health.status).toBe("online");
  });

  it("should connect to the fileapi server, get features", async () => {
    const result = await getFeatures();

    expect(result).toHaveProperty("available_features");
    expect(result).toHaveProperty("processor_metadata");
    expect(result).toHaveProperty("status");
    expect(result.status).toBe("success");
  });
});
