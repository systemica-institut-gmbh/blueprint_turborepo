import { EnvironmentManager } from '../core/environment';

interface RobotsConfig {
  baseUrl: string;
  userAgent?: string;
  allow?: string[];
  disallow?: string[];
  crawlDelay?: number;
  sitemap?: string | string[];
  host?: string;
  cleanParam?: string[];
}

interface RobotsRule {
  userAgent: string;
  allow?: string[];
  disallow?: string[];
  crawlDelay?: number;
}

export class RobotsGenerator {
  private static instance: RobotsGenerator;
  private environmentManager: EnvironmentManager;

  private constructor() {
    this.environmentManager = EnvironmentManager.getInstance();
  }

  public static getInstance(): RobotsGenerator {
    if (!RobotsGenerator.instance) {
      RobotsGenerator.instance = new RobotsGenerator();
    }
    return RobotsGenerator.instance;
  }

public generateRobotsTxt(config: RobotsConfig): string {
  const lines: string[] = [];

  // Add user agent and rules
  const userAgent = config.userAgent || '*';
  lines.push(`User-agent: ${userAgent}`);

  // Add disallow rules - check if disallow is explicitly provided
  if (config.disallow !== undefined) {
    // If disallow is explicitly provided (even if empty), use it as-is
    config.disallow.forEach(path => {
      lines.push(`Disallow: ${this.normalizePath(path)}`);
    });
  } else {
    // Default behavior: only block sensitive areas in production
    // In non-production, block everything
    const envManager = EnvironmentManager.getInstance();
    if (!envManager.isProduction()) {
      lines.push('Disallow: /');
    } else {
      // In production, use sensible defaults when no disallow specified
      lines.push('Disallow: /admin/');
      lines.push('Disallow: /api/');
      lines.push('Disallow: /private/');
    }
  }

  // Add allow rules if specified
  if (config.allow && config.allow.length > 0) {
    config.allow.forEach(path => {
      lines.push(`Allow: ${this.normalizePath(path)}`);
    });
  }

    // Add crawl delay
    if (config.crawlDelay) {
      lines.push(`Crawl-delay: ${config.crawlDelay}`);
    }

    // Add blank line before global directives
    lines.push('');

    // Add host directive
    if (config.host) {
      lines.push(`Host: ${config.host}`);
    }

    // Add clean-param directive
    if (config.cleanParam && config.cleanParam.length > 0) {
      config.cleanParam.forEach(param => {
        lines.push(`Clean-param: ${param}`);
      });
    }

    // Add sitemap(s)
    if (config.sitemap) {
      const sitemaps = Array.isArray(config.sitemap) ? config.sitemap : [config.sitemap];
      sitemaps.forEach(sitemap => {
        const sitemapUrl = sitemap.startsWith('http') 
          ? sitemap 
          : `${config.baseUrl}${sitemap.startsWith('/') ? sitemap : '/' + sitemap}`;
        lines.push(`Sitemap: ${sitemapUrl}`);
      });
    } else {
      // Default sitemap location
      lines.push(`Sitemap: ${config.baseUrl}/sitemap.xml`);
    }

    return lines.join('\n') + '\n';
  }

  public generateMultiAgentRobotsTxt(rules: RobotsRule[], config: Omit<RobotsConfig, 'userAgent' | 'allow' | 'disallow' | 'crawlDelay'>): string {
    const lines: string[] = [];

    // Add rules for each user agent
    rules.forEach((rule, index) => {
      if (index > 0) lines.push(''); // Add blank line between user agents
      
      lines.push(`User-agent: ${rule.userAgent}`);
      
      if (rule.allow && rule.allow.length > 0) {
        rule.allow.forEach(path => {
          lines.push(`Allow: ${this.normalizePath(path)}`);
        });
      }
      
      if (rule.disallow && rule.disallow.length > 0) {
        rule.disallow.forEach(path => {
          lines.push(`Disallow: ${this.normalizePath(path)}`);
        });
      }
      
      if (rule.crawlDelay) {
        lines.push(`Crawl-delay: ${rule.crawlDelay}`);
      }
    });

    // Add global directives
    lines.push('');
    
    if (config.host) {
      lines.push(`Host: ${config.host}`);
    }
    
    if (config.cleanParam && config.cleanParam.length > 0) {
      config.cleanParam.forEach(param => {
        lines.push(`Clean-param: ${param}`);
      });
    }

    // Add sitemap(s)
    if (config.sitemap) {
      const sitemaps = Array.isArray(config.sitemap) ? config.sitemap : [config.sitemap];
      sitemaps.forEach(sitemap => {
        const sitemapUrl = sitemap.startsWith('http') 
          ? sitemap 
          : `${config.baseUrl}${sitemap.startsWith('/') ? sitemap : '/' + sitemap}`;
        lines.push(`Sitemap: ${sitemapUrl}`);
      });
    } else {
      lines.push(`Sitemap: ${config.baseUrl}/sitemap.xml`);
    }

    return lines.join('\n') + '\n';
  }

  public generateEnvironmentAwareRobotsTxt(config: Omit<RobotsConfig, 'baseUrl'>): string {
    const env = this.environmentManager.getEnvironment();
    const baseUrl = env.baseUrl;

    if (!env.isProduction) {
      // Non-production: block all crawlers
      return this.generateRobotsTxt({
        ...config,
        baseUrl,
        userAgent: '*',
        disallow: ['/'],
        sitemap: `${baseUrl}/sitemap.xml`,
      });
    }

    // Production: use provided config or defaults
    return this.generateRobotsTxt({
      baseUrl,
      userAgent: '*',
      disallow: ['/admin/', '/api/', '/_next/', '/search?'],
      crawlDelay: 1,
      sitemap: `${baseUrl}/sitemap.xml`,
      ...config,
    });
  }

  public generateBotSpecificRobotsTxt(config: Omit<RobotsConfig, 'baseUrl'>): string {
    const env = this.environmentManager.getEnvironment();
    const baseUrl = env.baseUrl;

    const rules: RobotsRule[] = [
      // Google bots
      {
        userAgent: 'Googlebot',
        disallow: config.disallow || ['/admin/', '/api/', '/_next/'],
        allow: config.allow,
        crawlDelay: 1,
      },
      // Bing bot
      {
        userAgent: 'bingbot',
        disallow: config.disallow || ['/admin/', '/api/', '/_next/'],
        allow: config.allow,
        crawlDelay: 2,
      },
      // Social media crawlers
      {
        userAgent: 'facebookexternalhit',
        disallow: ['/admin/', '/api/'],
        allow: ['/'],
      },
      {
        userAgent: 'Twitterbot',
        disallow: ['/admin/', '/api/'],
        allow: ['/'],
      },
      // Generic crawlers
      {
        userAgent: '*',
        disallow: config.disallow || ['/admin/', '/api/', '/_next/', '/search?'],
        allow: config.allow,
        crawlDelay: config.crawlDelay || 5,
      },
    ];

    return this.generateMultiAgentRobotsTxt(rules, {
      baseUrl,
      sitemap: config.sitemap,
      host: config.host,
      cleanParam: config.cleanParam,
    });
  }

  public validateRobotsTxt(robotsTxt: string): { valid: boolean; errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];
    const lines = robotsTxt.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#'));

    let hasUserAgent = false;
    let hasSitemap = false;
    let currentUserAgent = '';

    for (const line of lines) {
      if (line.toLowerCase().startsWith('user-agent:')) {
        hasUserAgent = true;
        currentUserAgent = line.substring(11).trim();
        
        if (!currentUserAgent) {
          errors.push('User-agent directive is empty');
        }
      } else if (line.toLowerCase().startsWith('sitemap:')) {
        hasSitemap = true;
        const sitemapUrl = line.substring(8).trim();
        
        if (!sitemapUrl) {
          errors.push('Sitemap directive is empty');
        } else if (!sitemapUrl.startsWith('http')) {
          errors.push(`Invalid sitemap URL: ${sitemapUrl}`);
        }
      } else if (line.toLowerCase().startsWith('disallow:')) {
        if (!hasUserAgent) {
          errors.push('Disallow directive found before User-agent directive');
        }
        
        const path = line.substring(9).trim();
        if (path && !path.startsWith('/') && path !== '*') {
          warnings.push(`Disallow path should start with '/': ${path}`);
        }
      } else if (line.toLowerCase().startsWith('allow:')) {
        if (!hasUserAgent) {
          errors.push('Allow directive found before User-agent directive');
        }
        
        const path = line.substring(6).trim();
        if (path && !path.startsWith('/')) {
          warnings.push(`Allow path should start with '/': ${path}`);
        }
      } else if (line.toLowerCase().startsWith('crawl-delay:')) {
        const delay = line.substring(12).trim();
        const delayNum = parseInt(delay, 10);
        
        if (isNaN(delayNum) || delayNum < 0) {
          errors.push(`Invalid crawl-delay value: ${delay}`);
        }
      } else if (line.includes(':')) {
        const directive = (line.split(':')[0] ?? '').toLowerCase();
        if (directive && !['host', 'clean-param'].includes(directive)) {
          warnings.push(`Unknown directive: ${directive}`);
        }
      }
    }

    if (!hasUserAgent) {
      errors.push('No User-agent directive found');
    }

    if (!hasSitemap) {
      warnings.push('No Sitemap directive found');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  private normalizePath(path: string): string {
    // Ensure path starts with / unless it's a wildcard
    if (path === '*') return path;
    return path.startsWith('/') ? path : '/' + path;
  }
}