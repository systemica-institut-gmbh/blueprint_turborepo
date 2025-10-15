import { z } from 'zod';

export const OpenGraphImageSchema = z.object({
  url: z.string().url(),
  width: z.number().optional(),
  height: z.number().optional(),
  alt: z.string().optional(),
  type: z.string().optional(),
});

export const OpenGraphArticleSchema = z.object({
  publishedTime: z.string().optional(),
  modifiedTime: z.string().optional(),
  expirationTime: z.string().optional(),
  authors: z.array(z.string()).optional(),
  section: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

export const OpenGraphSchema = z.object({
  type: z.enum(['website', 'article', 'book', 'profile']).optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  url: z.string().url().optional(),
  siteName: z.string().optional(),
  locale: z.string().optional(),
  images: z.array(OpenGraphImageSchema).optional(),
  article: OpenGraphArticleSchema.optional(),
});

export const TwitterImageSchema = z.object({
  url: z.string().url(),
  alt: z.string().optional(),
});

export const TwitterSchema = z.object({
  card: z.enum(['summary', 'summary_large_image', 'app', 'player']).optional(),
  site: z.string().optional(),
  creator: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  images: z.array(TwitterImageSchema).optional(),
});

export const CanonicalSchema = z.union([
  z.string().url(),
  z.object({
    strategy: z.enum(['environment-aware', 'absolute', 'relative']),
    baseUrl: z.string().url().optional(),
    trailingSlash: z.boolean().optional(),
  }),
]);

export const StructuredDataSchema = z.object({
  '@context': z.string(),
  '@type': z.string(),
}).passthrough();

export const FaviconSchema = z.object({
  ico: z.string().optional(),
  svg: z.string().optional(),
  appleTouchIcon: z.string().optional(),
  safariPinnedTab: z.string().optional(),
  themeColor: z.string().optional(),
  maskIcon: z.string().optional(),
});

export const ManifestIconSchema = z.object({
  src: z.string(),
  sizes: z.string(),
  type: z.string(),
  purpose: z.string().optional(),
});

export const ManifestSchema = z.object({
  name: z.string(),
  shortName: z.string(),
  description: z.string(),
  startUrl: z.string().optional(),
  display: z.enum(['fullscreen', 'standalone', 'minimal-ui', 'browser']).optional(),
  backgroundColor: z.string().optional(),
  themeColor: z.string().optional(),
  icons: z.array(ManifestIconSchema).optional(),
});

export const AlternateRefSchema = z.object({
  href: z.string().url(),
  hreflang: z.string(),
});

export const SitemapSchema = z.object({
  baseUrl: z.string().url(),
  excludePaths: z.array(z.string()).optional(),
  includePaths: z.array(z.string()).optional(),
  generateRobotsTxt: z.boolean().optional(),
  changefreq: z.enum(['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never']).optional(),
  priority: z.number().min(0).max(1).optional(),
  lastmod: z.string().optional(),
  alternateRefs: z.array(AlternateRefSchema).optional(),
});

export const PerformanceSchema = z.object({
  preload: z.array(z.string()).optional(),
  prefetch: z.array(z.string()).optional(),
  dns: z.array(z.string()).optional(),
  lazyImages: z.boolean().optional(),
  criticalCss: z.boolean().optional(),
});

export const SEOConfigSchema = z.object({
  title: z.string().optional(),
  titleTemplate: z.string().optional(),
  description: z.string().max(160).optional(),
  keywords: z.array(z.string()).optional(),
  robots: z.string().optional(),
  canonical: CanonicalSchema.optional(),
  openGraph: OpenGraphSchema.optional(),
  twitter: TwitterSchema.optional(),
  structuredData: z.array(StructuredDataSchema).optional(),
  favicon: FaviconSchema.optional(),
  manifest: ManifestSchema.optional(),
  sitemap: SitemapSchema.optional(),
  performance: PerformanceSchema.optional(),
});

export type SEOConfigType = z.infer<typeof SEOConfigSchema>;

// Validation function
export function validateSEOConfig(config: unknown): SEOConfigType {
  try {
    return SEOConfigSchema.parse(config);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error(`SEO Configuration validation failed: ${error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')}`);
    }
    throw error;
  }
}