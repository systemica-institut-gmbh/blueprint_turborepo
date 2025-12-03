import type { SitemapConfig, AlternateRef } from '../types';
import { EnvironmentManager } from '../core/environment';

interface SitemapUrl {
  loc: string;
  lastmod?: string;
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
  alternates?: AlternateRef[];
}

export class SitemapGenerator {
  private static instance: SitemapGenerator;
  private environmentManager: EnvironmentManager;

  private constructor() {
    this.environmentManager = EnvironmentManager.getInstance();
  }

  public static getInstance(): SitemapGenerator {
    if (!SitemapGenerator.instance) {
      SitemapGenerator.instance = new SitemapGenerator();
    }
    return SitemapGenerator.instance;
  }

  public generateSitemap(urls: string[], config: SitemapConfig): string {
    const filteredUrls = this.filterUrls(urls, config);
    const sitemapUrls = this.buildSitemapUrls(filteredUrls, config);
    return this.buildXML(sitemapUrls);
  }

  public generateSitemapIndex(sitemaps: { loc: string; lastmod?: string }[]): string {
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ];

    sitemaps.forEach(sitemap => {
      xml.push('  <sitemap>');
      xml.push(`    <loc>${this.escapeXml(sitemap.loc)}</loc>`);
      if (sitemap.lastmod) {
        xml.push(`    <lastmod>${sitemap.lastmod}</lastmod>`);
      }
      xml.push('  </sitemap>');
    });

    xml.push('</sitemapindex>');
    return xml.join('\n');
  }

  public async generateDynamicSitemap(
    urlFetcher: () => Promise<string[]>,
    config: SitemapConfig
  ): Promise<string> {
    try {
      const urls = await urlFetcher();
      return this.generateSitemap(urls, config);
    } catch (error) {
      console.error('Error generating dynamic sitemap:', error);
      return this.generateSitemap([], config);
    }
  }

  public splitSitemap(urls: string[], maxUrls: number = 50000): string[][] {
    const chunks: string[][] = [];
    
    for (let i = 0; i < urls.length; i += maxUrls) {
      chunks.push(urls.slice(i, i + maxUrls));
    }
    
    return chunks;
  }

  private filterUrls(urls: string[], config: SitemapConfig): string[] {
    return urls.filter(url => {
      // Remove excluded paths
      if (config.excludePaths) {
        const isExcluded = config.excludePaths.some(pattern => {
          if (pattern.endsWith('*')) {
            return url.startsWith(pattern.slice(0, -1));
          }
          return url === pattern;
        });
        if (isExcluded) return false;
      }

      // If includePaths is specified, only include matching paths
      if (config.includePaths && config.includePaths.length > 0) {
        return config.includePaths.some(pattern => {
          if (pattern.endsWith('*')) {
            return url.startsWith(pattern.slice(0, -1));
          }
          return url === pattern;
        });
      }

      return true;
    });
  }

  private buildSitemapUrls(urls: string[], config: SitemapConfig): SitemapUrl[] {
    return urls.map(url => ({
      loc: this.resolveUrl(url, config.baseUrl),
      lastmod: config.lastmod || new Date().toISOString().split('T')[0],
      changefreq: config.changefreq || 'weekly',
      priority: config.priority || 0.7,
      alternates: config.alternateRefs,
    }));
  }

  private buildXML(urls: SitemapUrl[]): string {
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    ];

    // Add hreflang namespace if alternates are present
    const hasAlternates = urls.some(url => url.alternates && url.alternates.length > 0);
    if (hasAlternates) {
      xml[xml.length - 1] += ' xmlns:xhtml="http://www.w3.org/1999/xhtml"';
    }
    xml[xml.length - 1] += '>';

    urls.forEach(url => {
      xml.push('  <url>');
      xml.push(`    <loc>${this.escapeXml(url.loc)}</loc>`);
      
      if (url.lastmod) {
        xml.push(`    <lastmod>${url.lastmod}</lastmod>`);
      }
      
      if (url.changefreq) {
        xml.push(`    <changefreq>${url.changefreq}</changefreq>`);
      }
      
      if (url.priority !== undefined) {
        xml.push(`    <priority>${url.priority.toFixed(1)}</priority>`);
      }

      // Add alternate links for internationalization
      if (url.alternates && url.alternates.length > 0) {
        url.alternates.forEach(alt => {
          xml.push(`    <xhtml:link rel="alternate" hreflang="${alt.hreflang}" href="${this.escapeXml(alt.href)}" />`);
        });
      }

      xml.push('  </url>');
    });

    xml.push('</urlset>');
    return xml.join('\n');
  }

  private resolveUrl(url: string, baseUrl: string): string {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    
    const cleanBaseUrl = baseUrl.replace(/\/$/, '');
    const cleanUrl = url.startsWith('/') ? url : `/${url}`;
    
    return `${cleanBaseUrl}${cleanUrl}`;
  }

  private escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  public generateRobotsTxt(config: SitemapConfig & { 
    userAgent?: string;
    allow?: string[];
    disallow?: string[];
    crawlDelay?: number;
  }): string {
    const lines: string[] = [];
    
    const userAgent = config.userAgent || '*';
    lines.push(`User-agent: ${userAgent}`);
    
    if (config.allow) {
      config.allow.forEach(path => {
        lines.push(`Allow: ${path}`);
      });
    }
    
    if (config.disallow) {
      config.disallow.forEach(path => {
        lines.push(`Disallow: ${path}`);
      });
    } else if (config.excludePaths) {
      // Convert exclude paths to disallow rules
      config.excludePaths.forEach(path => {
        const robotsPath = path.endsWith('*') ? path : path + (path.endsWith('/') ? '*' : '/*');
        lines.push(`Disallow: ${robotsPath.replace('*', '')}`);
      });
    }
    
    if (config.crawlDelay) {
      lines.push(`Crawl-delay: ${config.crawlDelay}`);
    }
    
    lines.push(''); // Empty line before sitemap
    lines.push(`Sitemap: ${config.baseUrl}/sitemap.xml`);
    
    return lines.join('\n');
  }

  public validateSitemap(xml: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    try {
      // Basic XML structure validation
      if (!xml.includes('<?xml version="1.0"')) {
        errors.push('Missing XML declaration');
      }
      
      if (!xml.includes('<urlset') && !xml.includes('<sitemapindex')) {
        errors.push('Missing urlset or sitemapindex root element');
      }
      
      // URL count validation
      const urlMatches = xml.match(/<url>/g);
      if (urlMatches && urlMatches.length > 50000) {
        errors.push('Sitemap contains more than 50,000 URLs');
      }
      
      // Size validation (approximate)
      const sizeInBytes = Buffer.byteLength(xml, 'utf8');
      if (sizeInBytes > 50 * 1024 * 1024) { // 50MB limit
        errors.push('Sitemap size exceeds 50MB limit');
      }
      
      return {
        valid: errors.length === 0,
        errors,
      };
    } catch (error) {
      return {
        valid: false,
        errors: [`XML parsing error: ${error}`],
      };
    }
  }
}