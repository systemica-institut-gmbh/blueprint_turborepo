import type { SEOConfig } from '../types';

export const DEFAULT_SEO_CONFIG: Required<Pick<SEOConfig, 'titleTemplate' | 'robots' | 'canonical' | 'openGraph' | 'twitter'>> & SEOConfig = {
  titleTemplate: '%s',
  robots: 'index,follow',
  canonical: {
    strategy: 'environment-aware',
    trailingSlash: false,
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    images: [],
  },
  twitter: {
    card: 'summary_large_image',
  },
  favicon: {
    ico: '/favicon.ico',
    svg: '/favicon.svg',
    appleTouchIcon: '/apple-touch-icon.png',
    safariPinnedTab: '/safari-pinned-tab.svg',
    themeColor: '#000000',
  },
  sitemap: {
    baseUrl: 'http://localhost:3000',
    excludePaths: ['/admin/*', '/api/*', '/search*'],
    generateRobotsTxt: true,
    changefreq: 'weekly',
    priority: 0.7,
  },
  performance: {
    lazyImages: true,
    criticalCss: false,
    preload: [],
    prefetch: [],
    dns: [],
  },
};

export const ENVIRONMENT_CONFIGS = {
  development: {
    robots: 'noindex,nofollow',
    sitemap: {
      baseUrl: 'http://localhost:3000',
    },
  },
  staging: {
    robots: 'noindex,nofollow',
  },
  production: {
    robots: 'index,follow',
  },
};

export const CACHE_HEADERS = {
  STATIC_ASSETS: 'public, max-age=31536000, immutable',
  SITEMAP: 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800',
  ROBOTS: 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800',
  OG_IMAGES: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
  NO_CACHE: 'no-cache, no-store, must-revalidate',
};

export const META_LIMITS = {
  TITLE_MAX: 60,
  DESCRIPTION_MAX: 160,
  KEYWORDS_MAX: 10,
  OG_TITLE_MAX: 40,
  OG_DESCRIPTION_MAX: 130,
  TWITTER_TITLE_MAX: 70,
  TWITTER_DESCRIPTION_MAX: 200,
} as const;

export const STRUCTURED_DATA_TEMPLATES = {
  ORGANIZATION: {
    '@context': 'https://schema.org',
    '@type': 'Organization',
  },
  ARTICLE: {
    '@context': 'https://schema.org',
    '@type': 'Article',
  },
  BREADCRUMB_LIST: {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
  },
  WEBSITE: {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
  },
  LOCAL_BUSINESS: {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
  },
} as const;