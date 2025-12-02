import { describe, expect, it } from "bun:test";
import { StructuredDataManager } from "../src/core/structured-data";

describe("StructuredDataManager", () => {
  it("creates organization structured data", () => {
    const manager = StructuredDataManager.getInstance();
    const data = manager.createOrganization({
      name: "Example Corp",
      url: "https://example.com",
      logo: "https://example.com/logo.png",
    });

    expect(data["@type"]).toBe("Organization");
    expect(data.name).toBe("Example Corp");
  });

  it("serializes structured data arrays", () => {
    const manager = StructuredDataManager.getInstance();
    const payload = [
      manager.createOrganization({
        name: "Example Corp",
        url: "https://example.com",
        logo: "https://example.com/logo.png",
      }),
    ];

    const json = manager.serializeStructuredData(payload);
    expect(json).toContain("Example Corp");
  });
});

