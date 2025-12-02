import { describe, expect, it, beforeEach } from "bun:test";
import { ManifestGenerator } from "../src/static/manifest";
import { EnvironmentManager } from "../src/core/environment";

describe("ManifestGenerator", () => {
  beforeEach(() => {
    EnvironmentManager.resetInstance();
    EnvironmentManager.getInstance().updateEnvironment({
      baseUrl: "https://example.com",
      isProduction: true,
      isDevelopment: false,
      isStaging: false,
    });
  });

  it("generates a manifest with defaults and icons", () => {
    const generator = ManifestGenerator.getInstance();
    const manifest = generator.generateManifest({
      name: "Docs",
      shortName: "Docs",
      description: "Docs app",
      icons: [
        {
          src: "/icons/icon.png",
          sizes: "512x512",
          type: "image/png",
        },
      ],
    });

    expect(manifest.name).toBe("Docs");
    expect(manifest.start_url).toBe("/");
    expect(manifest.icons?.[0]?.src).toBe("https://example.com/icons/icon.png");
    expect(manifest.theme_color).toBe("#000000");
  });
});

