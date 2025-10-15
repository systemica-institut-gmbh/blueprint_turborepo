export { MetaManager } from './core/meta-manager';
export { EnvironmentManager } from './core/environment';
export { StructuredDataManager } from './core/structured-data';
export { SEOCache, cacheInstance, generateCacheHeaders } from './core/cache';

// Static utilities
export { SitemapGenerator } from './static/sitemap';

// Configuration and validation
export { validateSEOConfig, SEOConfigSchema } from './config/schema';
export { DEFAULT_SEO_CONFIG, ENVIRONMENT_CONFIGS, CACHE_HEADERS, META_LIMITS, STRUCTURED_DATA_TEMPLATES } from './config/defaults';

// Presets
export { presets, createBlogPreset, createEcommercePreset, createLandingPagePreset, createPortfolioPreset } from './presets';

// Types
export type {
  SEOConfig,
  CanonicalConfig,
  OpenGraphConfig,
  OpenGraphImage,
  OpenGraphArticle,
  TwitterConfig,
  StructuredDataItem,
  FaviconConfig,
  ManifestConfig,
  SitemapConfig,
  PerformanceConfig,
  SEOAnalysis,
  SEOIssue,
  SEORecommendation,
  CacheConfig,
  Environment,
  SEOContext,
  MetaTag,
  LinkTag,
  GeneratedSEO,
  AlternateRef,
  ManifestIcon,
  TwitterImage,
} from './types';

// Import the core classes
import { MetaManager } from './core/meta-manager';
import { EnvironmentManager } from './core/environment';
import { StructuredDataManager } from './core/structured-data';
import { SitemapGenerator } from './static/sitemap';
import { validateSEOConfig } from './config/schema';
import type { SEOConfig, SitemapConfig } from './types';

// Main SEO class for direct usage
export class SEO {
  private metaManager: MetaManager;
  private environmentManager: EnvironmentManager;
  private structuredDataManager: StructuredDataManager;

  constructor() {
    this.metaManager = MetaManager.getInstance();
    this.environmentManager = EnvironmentManager.getInstance();
    this.structuredDataManager = StructuredDataManager.getInstance();
  }

  /**
   * Generate SEO metadata for a given configuration
   */
  generate(config: SEOConfig, path?: string) {
    return this.metaManager.generateSEO(config, path);
  }

  /**
   * Get current environment information
   */
  getEnvironment() {
    return this.environmentManager.getEnvironment();
  }

  /**
   * Create structured data
   */
  createStructuredData() {
    return {
      organization: this.structuredDataManager.createOrganization.bind(this.structuredDataManager),
      article: this.structuredDataManager.createArticle.bind(this.structuredDataManager),
      breadcrumbList: this.structuredDataManager.createBreadcrumbList.bind(this.structuredDataManager),
      website: this.structuredDataManager.createWebsite.bind(this.structuredDataManager),
      localBusiness: this.structuredDataManager.createLocalBusiness.bind(this.structuredDataManager),
      product: this.structuredDataManager.createProduct.bind(this.structuredDataManager),
      faqPage: this.structuredDataManager.createFAQPage.bind(this.structuredDataManager),
    };
  }

  /**
   * Generate sitemap
   */
  generateSitemap(urls: string[], config: SitemapConfig) {
    const sitemapGenerator = SitemapGenerator.getInstance();
    return sitemapGenerator.generateSitemap(urls, config);
  }

  /**
   * Validate SEO configuration
   */
  validateConfig(config: unknown) {
    return validateSEOConfig(config);
  }
}

// Create singleton instance for easy access
export const seo = new SEO();

// Utility functions
export function createSEO() {
  return new SEO();
}

export function isProduction() {
  return EnvironmentManager.getInstance().isProduction();
}

export function isDevelopment() {
  return EnvironmentManager.getInstance().isDevelopment();
}

export function isStaging() {
  return EnvironmentManager.getInstance().isStaging();
}

export function getBaseUrl() {
  return EnvironmentManager.getInstance().getBaseUrl();
}

export function getCanonicalUrl(path: string = '') {
  return EnvironmentManager.getInstance().getCanonicalUrl(path);
}