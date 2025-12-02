import { describe, expect, it, beforeEach } from "bun:test";
import { MetaManager } from "../src/core/meta-manager";
import { EnvironmentManager } from "../src/core/environment";
import type { SEOConfig } from "../src/types";

describe("MetaManager", () => {
  beforeEach(() => {
    EnvironmentManager.resetInstance();
    EnvironmentManager.getInstance().updateEnvironment({
      baseUrl: "https://example.com",
      isProduction: true,
      isDevelopment: false,
      isStaging: false,
    });
  });

  it("generates meta and link tags based on SEO config", () => {
    const config: SEOConfig = {
      title: "Docs",
      description: "Documentation page",
      canonical: {
        strategy: "absolute",
        baseUrl: "https://example.com",
        trailingSlash: true,
      },
      keywords: ["seo", "docs"],
      openGraph: {
        title: "Docs OG",
        description: "Docs OG Description",
        url: "https://example.com/docs",
        images: [
          {
            url: "https://cdn.example.com/og.png",
            alt: "Docs OG Image",
          },
        ],
      },
    };

    const metaManager = MetaManager.getInstance();
    const seo = metaManager.generateSEO(config, "/docs");

    expect(seo.title).toBe("Docs");
    expect(seo.metaTags.some((tag) => tag.name === "description")).toBe(true);

    const canonicalTag = seo.linkTags.find((tag) => tag.rel === "canonical");
    expect(canonicalTag?.href).toBe("https://example.com/docs/");

    const ogTitle = seo.metaTags.find(
      (tag) => tag.property === "og:title",
    )?.content;
    expect(ogTitle).toBe("Docs OG");
  });
});

