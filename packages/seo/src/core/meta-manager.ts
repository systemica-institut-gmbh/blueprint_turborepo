import type { SEOConfig, MetaTag, LinkTag, GeneratedSEO, CanonicalConfig } from '../types';
import { EnvironmentManager } from './environment';
import { DEFAULT_SEO_CONFIG, META_LIMITS } from '../config/defaults';
import { cacheInstance } from './cache';

export class MetaManager {
  private static instance: MetaManager;
  private environmentManager: EnvironmentManager;

  private constructor() {
    this.environmentManager = EnvironmentManager.getInstance();
  }

  public static getInstance(): MetaManager {
    if (!MetaManager.instance) {
      MetaManager.instance = new MetaManager();
    }
    return MetaManager.instance;
  }

  public generateSEO(config: SEOConfig, path: string = ''): GeneratedSEO {
    const cacheKey = `seo:${this.hashConfig(config)}:${path}`;
    const cached = cacheInstance.get<GeneratedSEO>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const mergedConfig = this.mergeConfig(config);
    const result = this.buildSEO(mergedConfig, path);
    
    // Cache for 5 minutes
    cacheInstance.set(cacheKey, result, 1000 * 60 * 5);
    return result;
  }

  public generateDynamicSEO(baseConfig: SEOConfig, dynamicConfig: Partial<SEOConfig>, path: string = ''): GeneratedSEO {
    const mergedConfig = this.deepMergeConfigs(baseConfig, dynamicConfig);
    return this.generateSEO(mergedConfig, path);
  }

  public validateSEOConfig(config: SEOConfig): { valid: boolean; warnings: string[]; errors: string[] } {
    const warnings: string[] = [];
    const errors: string[] = [];

    // Title validation
    if (config.title) {
      if (config.title.length > META_LIMITS.TITLE_MAX) {
        warnings.push(`Title is too long (${config.title.length} chars, should be ≤${META_LIMITS.TITLE_MAX})`);
      }
      if (config.title.length < 10) {
        warnings.push(`Title is very short (${config.title.length} chars, consider expanding)`);
      }
    }

    // Description validation
    if (config.description) {
      if (config.description.length > META_LIMITS.DESCRIPTION_MAX) {
        warnings.push(`Description is too long (${config.description.length} chars, should be ≤${META_LIMITS.DESCRIPTION_MAX})`);
      }
      if (config.description.length < 50) {
        warnings.push(`Description is short (${config.description.length} chars, consider expanding)`);
      }
    } else {
      errors.push('Missing meta description');
    }

    // Keywords validation
    if (config.keywords && config.keywords.length > META_LIMITS.KEYWORDS_MAX) {
      warnings.push(`Too many keywords (${config.keywords.length}, should be ≤${META_LIMITS.KEYWORDS_MAX})`);
    }

    // Open Graph validation
    if (config.openGraph) {
      if (config.openGraph.title && config.openGraph.title.length > META_LIMITS.OG_TITLE_MAX) {
        warnings.push(`Open Graph title is too long (${config.openGraph.title.length} chars, should be ≤${META_LIMITS.OG_TITLE_MAX})`);
      }
      if (config.openGraph.description && config.openGraph.description.length > META_LIMITS.OG_DESCRIPTION_MAX) {
        warnings.push(`Open Graph description is too long (${config.openGraph.description.length} chars, should be ≤${META_LIMITS.OG_DESCRIPTION_MAX})`);
      }
      if (!config.openGraph.images || config.openGraph.images.length === 0) {
        warnings.push('Missing Open Graph image for better social sharing');
      }
    } else {
      warnings.push('Missing Open Graph configuration for social media sharing');
    }

    // Twitter validation
    if (config.twitter) {
      if (config.twitter.title && config.twitter.title.length > META_LIMITS.TWITTER_TITLE_MAX) {
        warnings.push(`Twitter title is too long (${config.twitter.title.length} chars, should be ≤${META_LIMITS.TWITTER_TITLE_MAX})`);
      }
      if (config.twitter.description && config.twitter.description.length > META_LIMITS.TWITTER_DESCRIPTION_MAX) {
        warnings.push(`Twitter description is too long (${config.twitter.description.length} chars, should be ≤${META_LIMITS.TWITTER_DESCRIPTION_MAX})`);
      }
    }

    // Canonical validation
    if (config.canonical && typeof config.canonical === 'string') {
      try {
        new URL(config.canonical);
      } catch {
        errors.push('Invalid canonical URL format');
      }
    }

    return {
      valid: errors.length === 0,
      warnings,
      errors,
    };
  }

  public optimizeForSocialMedia(config: SEOConfig): SEOConfig {
    const optimized = { ...config };

    // Ensure Open Graph is configured
    if (!optimized.openGraph) {
      optimized.openGraph = {};
    }

    // Use title for OG title if not set
    if (!optimized.openGraph.title && optimized.title) {
      optimized.openGraph.title = this.truncateText(optimized.title, META_LIMITS.OG_TITLE_MAX);
    }

    // Use description for OG description if not set
    if (!optimized.openGraph.description && optimized.description) {
      optimized.openGraph.description = this.truncateText(optimized.description, META_LIMITS.OG_DESCRIPTION_MAX);
    }

    // Set default OG type
    if (!optimized.openGraph.type) {
      optimized.openGraph.type = 'website';
    }

    // Ensure Twitter configuration
    if (!optimized.twitter) {
      optimized.twitter = {};
    }

    // Set default Twitter card
    if (!optimized.twitter.card) {
      optimized.twitter.card = 'summary_large_image';
    }

    // Use title for Twitter title if not set
    if (!optimized.twitter.title && optimized.title) {
      optimized.twitter.title = this.truncateText(optimized.title, META_LIMITS.TWITTER_TITLE_MAX);
    }

    // Use description for Twitter description if not set
    if (!optimized.twitter.description && optimized.description) {
      optimized.twitter.description = this.truncateText(optimized.description, META_LIMITS.TWITTER_DESCRIPTION_MAX);
    }

    return optimized;
  }

  public generateArticleSEO(articleData: {
    title: string;
    excerpt: string;
    publishedAt: string;
    updatedAt?: string;
    author: {
      name: string;
      url?: string;
    };
    tags?: string[];
    category?: string;
    featuredImage?: string;
    slug: string;
  }): SEOConfig {
    const baseUrl = this.environmentManager.getBaseUrl();
    const articleUrl = `${baseUrl}/blog/${articleData.slug}`;

    return {
      title: articleData.title,
      description: articleData.excerpt,
      canonical: {
        strategy: 'absolute',
        baseUrl: articleUrl,
      },
      keywords: articleData.tags,
      openGraph: {
        type: 'article',
        title: articleData.title,
        description: articleData.excerpt,
        url: articleUrl,
        images: articleData.featuredImage ? [{
          url: articleData.featuredImage,
          width: 1200,
          height: 630,
          alt: articleData.title,
        }] : [],
        article: {
          publishedTime: articleData.publishedAt,
          modifiedTime: articleData.updatedAt || articleData.publishedAt,
          authors: [articleData.author.name],
          section: articleData.category,
          tags: articleData.tags,
        },
      },
      twitter: {
        card: 'summary_large_image',
        title: articleData.title,
        description: articleData.excerpt,
        images: articleData.featuredImage ? [{
          url: articleData.featuredImage,
          alt: articleData.title,
        }] : [],
      },
      structuredData: [{
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: articleData.title,
        description: articleData.excerpt,
        image: articleData.featuredImage ? [articleData.featuredImage] : [],
        datePublished: articleData.publishedAt,
        dateModified: articleData.updatedAt || articleData.publishedAt,
        mainEntityOfPage: articleUrl,
        author: {
          '@type': 'Person',
          name: articleData.author.name,
          url: articleData.author.url,
        },
        publisher: {
          '@type': 'Organization',
          name: 'Your Site Name', // This should come from global config
          logo: {
            '@type': 'ImageObject',
            url: `${baseUrl}/logo.png`,
          },
        },
      }],
    };
  }

  public generateProductSEO(productData: {
    name: string;
    description: string;
    price: number;
    currency: string;
    availability: 'in_stock' | 'out_of_stock' | 'preorder';
    images: string[];
    brand?: string;
    sku?: string;
    rating?: {
      value: number;
      count: number;
    };
    slug: string;
  }): SEOConfig {
    const baseUrl = this.environmentManager.getBaseUrl();
    const productUrl = `${baseUrl}/products/${productData.slug}`;

    const title = `${productData.name} - ${productData.brand || 'Your Store'}`;
    const description = `${productData.description} Price: ${productData.currency} ${productData.price}`;

    return {
      title,
      description,
      canonical: {
        strategy: 'absolute',
        baseUrl: productUrl,
      },
      openGraph: {
        type: 'website',
        title,
        description,
        url: productUrl,
        images: productData.images.map(image => ({
          url: image,
          width: 800,
          height: 600,
          alt: productData.name,
        })),
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: productData.images.map(image => ({
          url: image,
          alt: productData.name,
        })),
      },
      structuredData: [{
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: productData.name,
        description: productData.description,
        image: productData.images,
        brand: productData.brand ? {
          '@type': 'Brand',
          name: productData.brand,
        } : undefined,
        sku: productData.sku,
        offers: {
          '@type': 'Offer',
          price: productData.price.toString(),
          priceCurrency: productData.currency,
          availability: this.mapAvailabilityToSchema(productData.availability),
          url: productUrl,
        },
        aggregateRating: productData.rating ? {
          '@type': 'AggregateRating',
          ratingValue: productData.rating.value,
          reviewCount: productData.rating.count,
        } : undefined,
      }],
    };
  }

  public generateListingSEO(listingData: {
    title: string;
    description: string;
    itemCount?: number;
    currentPage?: number;
    totalPages?: number;
    path: string;
  }): SEOConfig {
    let title = listingData.title;
    let description = listingData.description;

    // Add pagination info to title
    if (listingData.currentPage && listingData.currentPage > 1) {
      title += ` - Page ${listingData.currentPage}`;
    }

    // Add item count to description
    if (listingData.itemCount) {
      description += ` Browse ${listingData.itemCount} items.`;
    }

    // Add pagination info to description
    if (listingData.totalPages && listingData.totalPages > 1) {
      description += ` Page ${listingData.currentPage || 1} of ${listingData.totalPages}.`;
    }

    return {
      title,
      description,
      canonical: {
        strategy: 'environment-aware',
      },
      // Noindex paginated pages beyond page 1
      robots: (listingData.currentPage && listingData.currentPage > 1) ? 'noindex,follow' : 'index,follow',
      openGraph: {
        type: 'website',
        title,
        description,
      },
      twitter: {
        card: 'summary',
        title,
        description,
      },
    };
  }

  private mergeConfig(config: SEOConfig): SEOConfig {
    const environmentDefaults = this.getEnvironmentDefaults();
    
    return {
      ...DEFAULT_SEO_CONFIG,
      ...environmentDefaults,
      ...config,
      openGraph: {
        ...DEFAULT_SEO_CONFIG.openGraph,
        ...environmentDefaults.openGraph,
        ...config.openGraph,
      },
      twitter: {
        ...DEFAULT_SEO_CONFIG.twitter,
        ...environmentDefaults.twitter,
        ...config.twitter,
      },
      favicon: {
        ...DEFAULT_SEO_CONFIG.favicon,
        ...config.favicon,
      },
      performance: {
        ...DEFAULT_SEO_CONFIG.performance,
        ...config.performance,
      },
    };
  }

  private deepMergeConfigs(base: SEOConfig, override: Partial<SEOConfig>): SEOConfig {
    const result = { ...base };

    Object.keys(override).forEach(key => {
      const overrideValue = override[key as keyof SEOConfig];
      const baseValue = base[key as keyof SEOConfig];

      if (overrideValue !== undefined) {
        if (typeof overrideValue === 'object' && !Array.isArray(overrideValue) && overrideValue !== null &&
            typeof baseValue === 'object' && !Array.isArray(baseValue) && baseValue !== null) {
          (result as any)[key] = { ...baseValue, ...overrideValue };
        } else {
          (result as any)[key] = overrideValue;
        }
      }
    });

    return result;
  }

  private getEnvironmentDefaults(): Partial<SEOConfig> {
    const env = this.environmentManager.getEnvironment();
    
    return {
      robots: this.environmentManager.getRobotsDefault(),
      openGraph: {
        url: env.baseUrl,
      },
      canonical: {
        strategy: 'environment-aware',
        baseUrl: env.baseUrl,
      },
    };
  }

  private buildSEO(config: SEOConfig, path: string): GeneratedSEO {
    const title = this.buildTitle(config);
    const metaTags = this.buildMetaTags(config);
    const linkTags = this.buildLinkTags(config, path);
    const structuredData = config.structuredData || [];
    const scripts = this.buildScripts(config);

    return {
      title,
      metaTags,
      linkTags,
      structuredData,
      scripts,
    };
  }

  private buildTitle(config: SEOConfig): string {
    if (!config.title) return '';
    
    if (config.titleTemplate && config.titleTemplate !== '%s') {
      return config.titleTemplate.replace('%s', config.title);
    }
    
    return this.truncateText(config.title, META_LIMITS.TITLE_MAX);
  }

  private buildMetaTags(config: SEOConfig): MetaTag[] {
    const tags: MetaTag[] = [];

    // Basic meta tags
    if (config.description) {
      tags.push({
        name: 'description',
        content: this.truncateText(config.description, META_LIMITS.DESCRIPTION_MAX),
      });
    }

    if (config.keywords && config.keywords.length > 0) {
      tags.push({
        name: 'keywords',
        content: config.keywords.slice(0, META_LIMITS.KEYWORDS_MAX).join(', '),
      });
    }

    if (config.robots) {
      tags.push({
        name: 'robots',
        content: config.robots,
      });
    }

    // Viewport (always include for mobile optimization)
    tags.push({
      name: 'viewport',
      content: 'width=device-width, initial-scale=1',
    });

    // Open Graph tags
    if (config.openGraph) {
      const og = config.openGraph;
      
      if (og.type) {
        tags.push({ property: 'og:type', content: og.type });
      }
      
      if (og.title) {
        tags.push({ 
          property: 'og:title', 
          content: this.truncateText(og.title, META_LIMITS.OG_TITLE_MAX) 
        });
      }
      
      if (og.description) {
        tags.push({ 
          property: 'og:description', 
          content: this.truncateText(og.description, META_LIMITS.OG_DESCRIPTION_MAX) 
        });
      }
      
      if (og.url) {
        tags.push({ property: 'og:url', content: og.url });
      }
      
      if (og.siteName) {
        tags.push({ property: 'og:site_name', content: og.siteName });
      }
      
      if (og.locale) {
        tags.push({ property: 'og:locale', content: og.locale });
      }

      // Open Graph images
      if (og.images && og.images.length > 0) {
        og.images.forEach(image => {
          tags.push({ property: 'og:image', content: image.url });
          if (image.width) tags.push({ property: 'og:image:width', content: image.width.toString() });
          if (image.height) tags.push({ property: 'og:image:height', content: image.height.toString() });
          if (image.alt) tags.push({ property: 'og:image:alt', content: image.alt });
          if (image.type) tags.push({ property: 'og:image:type', content: image.type });
        });
      }

      // Article-specific Open Graph
      if (og.article && og.type === 'article') {
        const article = og.article;
        if (article.publishedTime) tags.push({ property: 'article:published_time', content: article.publishedTime });
        if (article.modifiedTime) tags.push({ property: 'article:modified_time', content: article.modifiedTime });
        if (article.expirationTime) tags.push({ property: 'article:expiration_time', content: article.expirationTime });
        if (article.authors) article.authors.forEach(author => tags.push({ property: 'article:author', content: author }));
        if (article.section) tags.push({ property: 'article:section', content: article.section });
        if (article.tags) article.tags.forEach(tag => tags.push({ property: 'article:tag', content: tag }));
      }

      // Book-specific Open Graph
      if (og.book && og.type === 'book') {
        const book = og.book;
        if (book.authors) book.authors.forEach(author => tags.push({ property: 'book:author', content: author }));
        if (book.isbn) tags.push({ property: 'book:isbn', content: book.isbn });
        if (book.releaseDate) tags.push({ property: 'book:release_date', content: book.releaseDate });
        if (book.tags) book.tags.forEach(tag => tags.push({ property: 'book:tag', content: tag }));
      }

      // Profile-specific Open Graph
      if (og.profile && og.type === 'profile') {
        const profile = og.profile;
        if (profile.firstName) tags.push({ property: 'profile:first_name', content: profile.firstName });
        if (profile.lastName) tags.push({ property: 'profile:last_name', content: profile.lastName });
        if (profile.username) tags.push({ property: 'profile:username', content: profile.username });
        if (profile.gender) tags.push({ property: 'profile:gender', content: profile.gender });
      }
    }

    // Twitter Card tags
    if (config.twitter) {
      const twitter = config.twitter;
      
      if (twitter.card) {
        tags.push({ name: 'twitter:card', content: twitter.card });
      }
      
      if (twitter.site) {
        tags.push({ name: 'twitter:site', content: twitter.site });
      }
      
      if (twitter.creator) {
        tags.push({ name: 'twitter:creator', content: twitter.creator });
      }
      
      if (twitter.title) {
        tags.push({ 
          name: 'twitter:title', 
          content: this.truncateText(twitter.title, META_LIMITS.TWITTER_TITLE_MAX) 
        });
      }
      
      if (twitter.description) {
        tags.push({ 
          name: 'twitter:description', 
          content: this.truncateText(twitter.description, META_LIMITS.TWITTER_DESCRIPTION_MAX) 
        });
      }

      const primaryImage = twitter.images?.[0];
      if (primaryImage?.url) {
        tags.push({ name: 'twitter:image', content: primaryImage.url });
        if (primaryImage.alt) {
          tags.push({ name: 'twitter:image:alt', content: primaryImage.alt });
        }
      }
    }

    // Additional meta tags for performance
    if (config.performance) {
      const perf = config.performance;
      
      // DNS prefetch
      if (perf.dns && perf.dns.length > 0) {
        perf.dns.forEach(domain => {
          // These will be added as link tags, not meta tags
        });
      }
    }

    return tags;
  }

  private buildLinkTags(config: SEOConfig, path: string): LinkTag[] {
    const tags: LinkTag[] = [];

    // Canonical URL
    if (config.canonical) {
      let canonicalUrl: string;
      
      if (typeof config.canonical === 'string') {
        canonicalUrl = config.canonical;
      } else {
        const canonicalConfig = config.canonical as CanonicalConfig;
        switch (canonicalConfig.strategy) {
          case 'environment-aware':
            canonicalUrl = this.environmentManager.getCanonicalUrl(path);
            break;
          case 'absolute':
            canonicalUrl = `${canonicalConfig.baseUrl || this.environmentManager.getBaseUrl()}${path.startsWith('/') ? path : '/' + path}`;
            break;
          case 'relative':
            canonicalUrl = path;
            break;
          default:
            canonicalUrl = this.environmentManager.getCanonicalUrl(path);
        }
        
        if (canonicalConfig.trailingSlash && !canonicalUrl.endsWith('/') && !canonicalUrl.includes('?') && canonicalUrl !== '/') {
          canonicalUrl += '/';
        } else if (canonicalConfig.trailingSlash === false && canonicalUrl.endsWith('/') && canonicalUrl !== '/') {
          canonicalUrl = canonicalUrl.slice(0, -1);
        }
      }
      
      tags.push({ rel: 'canonical', href: canonicalUrl });
    }

    // Favicon and app icons
    if (config.favicon) {
      const favicon = config.favicon;
      
      if (favicon.ico) {
        tags.push({ rel: 'icon', href: favicon.ico, sizes: 'any' });
      }
      
      if (favicon.svg) {
        tags.push({ rel: 'icon', type: 'image/svg+xml', href: favicon.svg });
      }
      
      if (favicon.appleTouchIcon) {
        tags.push({ rel: 'apple-touch-icon', href: favicon.appleTouchIcon });
      }
      
      if (favicon.safariPinnedTab) {
        tags.push({ 
          rel: 'mask-icon', 
          href: favicon.safariPinnedTab,
          color: favicon.themeColor || '#000000'
        });
      }
    }

    // Manifest
    if (config.manifest) {
      tags.push({ rel: 'manifest', href: '/site.webmanifest' });
    }

    // Performance hints
    if (config.performance) {
      const perf = config.performance;
      
      if (perf.preload) {
        perf.preload.forEach(url => {
          tags.push({ 
            rel: 'preload', 
            href: url, 
            as: this.getResourceType(url),
            crossorigin: url.includes('font') ? 'anonymous' : undefined
          });
        });
      }
      
      if (perf.prefetch) {
        perf.prefetch.forEach(url => {
          tags.push({ rel: 'prefetch', href: url });
        });
      }
      
      if (perf.dns) {
        perf.dns.forEach(url => {
          tags.push({ rel: 'dns-prefetch', href: url });
        });
      }
    }

    return tags;
  }

  private buildScripts(config: SEOConfig): string[] {
    const scripts: string[] = [];

    // Theme color meta tag
    if (config.favicon?.themeColor) {
      scripts.push(`<meta name="theme-color" content="${config.favicon.themeColor}" />`);
    }

    // Additional scripts can be added here for specific SEO needs
    
    return scripts;
  }

  private truncateText(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    
    // Try to truncate at word boundary
    const truncated = text.substring(0, maxLength - 3);
    const lastSpace = truncated.lastIndexOf(' ');
    
    if (lastSpace > maxLength * 0.8) {
      return truncated.substring(0, lastSpace) + '...';
    }
    
    return truncated + '...';
  }

  private getResourceType(url: string): string {
    const ext = url.split('.').pop()?.toLowerCase();
    
    switch (ext) {
      case 'css':
        return 'style';
      case 'js':
        return 'script';
      case 'woff':
      case 'woff2':
      case 'ttf':
      case 'otf':
        return 'font';
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'webp':
      case 'avif':
        return 'image';
      case 'mp4':
      case 'webm':
        return 'video';
      case 'mp3':
      case 'ogg':
        return 'audio';
      default:
        return 'fetch';
    }
  }

  private mapAvailabilityToSchema(availability: string): string {
    switch (availability) {
      case 'in_stock':
        return 'https://schema.org/InStock';
      case 'out_of_stock':
        return 'https://schema.org/OutOfStock';
      case 'preorder':
        return 'https://schema.org/PreOrder';
      default:
        return 'https://schema.org/InStock';
    }
  }

  private hashConfig(config: SEOConfig): string {
    // Simple hash function for caching
    const str = JSON.stringify(config);
    let hash = 0;
    
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    
    return Math.abs(hash).toString(36);
  }
}