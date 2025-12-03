import { describe, expect, it } from "bun:test";
import { SitemapGenerator } from "../src/static/sitemap";
import type { SitemapConfig } from "../src/types";

const baseConfig: SitemapConfig = {
  baseUrl: "https://example.com",
  excludePaths: [],
};

describe("SitemapGenerator", () => {
  it("generates a valid sitemap xml", () => {
    const generator = SitemapGenerator.getInstance();
    const xml = generator.generateSitemap(["/", "/about"], baseConfig);

    expect(xml).toContain("<urlset");
    expect(xml).toContain("https://example.com");
  });

  it("splits large sitemaps into chunks", () => {
    const generator = SitemapGenerator.getInstance();
    const urls = Array.from({ length: 3 }, (_, i) => `/page-${i}`);
    const chunks = generator.splitSitemap(urls, 2);

    expect(chunks.length).toBe(2);
    expect(chunks[0].length).toBe(2);
    expect(chunks[1].length).toBe(1);
  });
});
