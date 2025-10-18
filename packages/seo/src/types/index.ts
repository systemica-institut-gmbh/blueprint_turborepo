export interface SEOConfig {
  title?: string;
  titleTemplate?: string;
  description?: string;
  keywords?: string[];
  robots?: string;
  canonical?: string | CanonicalConfig;
  openGraph?: OpenGraphConfig;
  twitter?: TwitterConfig;
  structuredData?: StructuredDataItem[];
  favicon?: FaviconConfig;
  manifest?: ManifestConfig;
  sitemap?: SitemapConfig;
  performance?: PerformanceConfig;
}

export interface CanonicalConfig {
  strategy: 'environment-aware' | 'absolute' | 'relative';
  baseUrl?: string;
  trailingSlash?: boolean;
}

export interface OpenGraphConfig {
  type?: 'website' | 'article' | 'book' | 'profile';
  title?: string;
  description?: string;
  url?: string;
  siteName?: string;
  locale?: string;
  images?: OpenGraphImage[];
  article?: OpenGraphArticle;
  book?: OpenGraphBook;
  profile?: OpenGraphProfile;
}

export interface OpenGraphImage {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
  type?: string;
}

export interface OpenGraphArticle {
  publishedTime?: string;
  modifiedTime?: string;
  expirationTime?: string;
  authors?: string[];
  section?: string;
  tags?: string[];
}

export interface OpenGraphBook {
  authors?: string[];
  isbn?: string;
  releaseDate?: string;
  tags?: string[];
}

export interface OpenGraphProfile {
  firstName?: string;
  lastName?: string;
  username?: string;
  gender?: string;
}

export interface TwitterConfig {
  card?: 'summary' | 'summary_large_image' | 'app' | 'player';
  site?: string;
  creator?: string;
  title?: string;
  description?: string;
  images?: TwitterImage[];
}

export interface TwitterImage {
  url: string;
  alt?: string;
}

export interface StructuredDataItem {
  '@context': string;
  '@type': string;
  [key: string]: any;
}

export interface FaviconConfig {
  ico?: string;
  svg?: string;
  appleTouchIcon?: string;
  safariPinnedTab?: string;
  themeColor?: string;
  maskIcon?: string;
}

export interface ManifestConfig {
  name: string;
  shortName: string;
  description: string;
  startUrl?: string;
  display?: 'fullscreen' | 'standalone' | 'minimal-ui' | 'browser';
  backgroundColor?: string;
  themeColor?: string;
  icons?: ManifestIcon[];
}

export interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose?: string;
}

export interface SitemapConfig {
  baseUrl: string;
  excludePaths?: string[];
  includePaths?: string[];
  generateRobotsTxt?: boolean;
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
  lastmod?: string;
  alternateRefs?: AlternateRef[];
}

export interface AlternateRef {
  href: string;
  hreflang: string;
}

export interface PerformanceConfig {
  preload?: string[];
  prefetch?: string[];
  dns?: string[];
  lazyImages?: boolean;
  criticalCss?: boolean;
}

export interface SEOAnalysis {
  score: number;
  issues: SEOIssue[];
  recommendations: SEORecommendation[];
}

export interface SEOIssue {
  type: 'error' | 'warning' | 'info';
  category: 'meta' | 'structure' | 'performance' | 'accessibility';
  message: string;
  element?: string;
  line?: number;
}

export interface SEORecommendation {
  priority: 'high' | 'medium' | 'low';
  category: string;
  message: string;
  action: string;
}

export interface CacheConfig {
  maxAge: number;
  sMaxAge?: number;
  staleWhileRevalidate?: number;
  immutable?: boolean;
}

export interface Environment {
  isDevelopment: boolean;
  isStaging: boolean;
  isProduction: boolean;
  baseUrl: string;
}

export interface SEOContext {
  config: SEOConfig;
  environment: Environment;
  cache: Map<string, any>;
}

export interface MetaTag {
  name?: string;
  property?: string;
  content: string;
  httpEquiv?: string;
}

export interface LinkTag {
  rel: string;
  href?: string;
  type?: string;
  sizes?: string;
  color?: string;
  as?: string;
  crossorigin?: string;
}

export interface GeneratedSEO {
  title: string;
  metaTags: MetaTag[];
  linkTags: LinkTag[];
  structuredData: StructuredDataItem[];
  scripts: string[];
}