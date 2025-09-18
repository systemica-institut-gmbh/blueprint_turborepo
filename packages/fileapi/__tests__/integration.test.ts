import { describe, expect, test } from "bun:test";
import "./setup";
import { FileApiClient } from "../src/services/client.ts";

describe("integration: fileapi live service", () => {
  test("health, token issue, and features endpoints respond", async () => {
    const baseUrl = process.env.FILEAPI_BASE_URL || "http://localhost:3888";
    const apiKey = process.env.FILEAPI_API_KEY || "";

    const client = new FileApiClient({
      baseUrl,
      auth: { type: "none" },
      autoAuthenticate: false,
    });

    const health = await client.health();
    expect(health).toBeTruthy();

    if (apiKey) {
      await client.authenticate(apiKey);
    }

    const features = await client.features();
    expect(features).toBeTruthy();
  });
});
