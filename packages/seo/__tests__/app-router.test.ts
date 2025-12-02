import { describe, expect, it, beforeEach } from "bun:test";
import { createMetadata } from "../src/nextjs/app-router";
import { EnvironmentManager } from "../src/core/environment";
import type { SEOConfig } from "../src/types";

describe("createMetadata", () => {
  beforeEach(() => {
    EnvironmentManager.resetInstance();
    EnvironmentManager.getInstance().updateEnvironment({
      baseUrl: "https://example.com",
      isProduction: true,
      isDevelopment: false,
      isStaging: false,
    });
  });

  it("produces Next.js metadata from SEO config", () => {
    const metadata = createMetadata({
      title: "Landing",
      description: "Landing description",
      canonical: "https://example.com/landing",
      openGraph: {
        title: "Landing OG",
        description: "OG description",
        url: "https://example.com/landing",
        images: [{ url: "https://cdn.example.com/landing.png" }],
      },
      twitter: {
        card: "summary_large_image",
        site: "@example",
      },
    } as SEOConfig);

    expect(metadata.title).toBe("Landing");
    expect(metadata.description).toBe("Landing description");
    expect(metadata.openGraph?.title).toBe("Landing OG");
    expect(metadata.alternates?.canonical).toBe("https://example.com/landing");
  });
});

