import { describe, expect, it } from "bun:test";
import { RobotsGenerator } from "../src/static/robots";
import { EnvironmentManager } from "../src/core/environment";

describe("RobotsGenerator", () => {
  it("creates robots.txt with explicit rules", () => {
    EnvironmentManager.resetInstance();
    EnvironmentManager.getInstance().updateEnvironment({
      baseUrl: "https://example.com",
      isProduction: true,
      isDevelopment: false,
      isStaging: false,
    });

    const generator = RobotsGenerator.getInstance();
    const robots = generator.generateRobotsTxt({
      baseUrl: "https://example.com",
      userAgent: "Googlebot",
      allow: ["/public"],
      disallow: ["/admin"],
      sitemap: "/sitemap.xml",
    });

    expect(robots).toContain("User-agent: Googlebot");
    expect(robots).toContain("Allow: /public");
    expect(robots).toContain("Disallow: /admin");
    expect(robots).toContain("Sitemap: https://example.com/sitemap.xml");
  });
});

