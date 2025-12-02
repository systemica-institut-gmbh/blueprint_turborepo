import fs from 'fs/promises';
import path from 'path';
import type { SEOConfig } from '../types';
import { SitemapGenerator } from '../static/sitemap';
import { RobotsGenerator } from '../static/robots';
import { ManifestGenerator } from '../static/manifest';
import { MetaManager } from '../core/meta-manager';

// Node.js specific utilities for server-side SEO generation
export class NodeSEOGenerator {
  private sitemapGenerator: SitemapGenerator;
  private robotsGenerator: RobotsGenerator;
  private manifestGenerator: ManifestGenerator;
  private metaManager: MetaManager;

  constructor() {
    this.sitemapGenerator = SitemapGenerator.getInstance();
    this.robotsGenerator = RobotsGenerator.getInstance();
    this.manifestGenerator = ManifestGenerator.getInstance();
    this.metaManager = MetaManager.getInstance();
  }

  // Generate static SEO files for deployment
  async generateStaticFiles(config: {
    sitemap: {
      baseUrl: string;
      urls: string[];
      excludePaths?: string[];
      generateRobotsTxt?: boolean;
    };
    manifest?: {
      name: string;
      shortName: string;
      description: string;
      themeColor?: string;
      backgroundColor?: string;
    };
    outputDir: string;
  }) {
    await fs.mkdir(config.outputDir, { recursive: true });

    // Generate sitemap
    const sitemap = this.sitemapGenerator.generateSitemap(config.sitemap.urls, {
      baseUrl: config.sitemap.baseUrl,
      excludePaths: config.sitemap.excludePaths ?? [],
    });

    await fs.writeFile(path.join(config.outputDir, 'sitemap.xml'), sitemap);

    // Generate robots.txt
    if (config.sitemap.generateRobotsTxt !== false) {
      // Set base URL on the robots generator
      const robots = this.robotsGenerator.generateRobotsTxt({
        disallow: config.sitemap.excludePaths ?? [],
        baseUrl: config.sitemap.baseUrl,
      });
      
      await fs.writeFile(path.join(config.outputDir, 'robots.txt'), robots);
    }

    // Generate manifest
    if (config.manifest) {
      const manifest = this.manifestGenerator.generateManifest({
        name: config.manifest.name,
        shortName: config.manifest.shortName,
        description: config.manifest.description,
        themeColor: config.manifest.themeColor ?? '#000000',
        backgroundColor: config.manifest.backgroundColor ?? '#ffffff',
      });

      await fs.writeFile(
        path.join(config.outputDir, 'site.webmanifest'),
        this.manifestGenerator.serializeManifest(manifest)
      );
    }
  }

  // Generate SEO metadata for server-side rendering
  generateSSRMetadata(config: SEOConfig, path: string = '/') {
    const seo = this.metaManager.generateSEO(config, path);

    return {
      title: seo.title,
      metaTags: seo.metaTags.map(tag => {
        const attrs: string[] = [];
        
        if (tag.name) attrs.push(`name="${this.escapeHtml(tag.name)}"`);
        if (tag.property) attrs.push(`property="${this.escapeHtml(tag.property)}"`);
        if (tag.httpEquiv) attrs.push(`http-equiv="${this.escapeHtml(tag.httpEquiv)}"`);
        
        attrs.push(`content="${this.escapeHtml(tag.content)}"`);
        
        return `<meta ${attrs.join(' ')} />`;
      }),
      linkTags: seo.linkTags.map(tag => {
        const attrs: string[] = [`rel="${this.escapeHtml(tag.rel)}"`];
        
        if (tag.href) attrs.push(`href="${this.escapeHtml(tag.href)}"`);
        if (tag.type) attrs.push(`type="${this.escapeHtml(tag.type)}"`);
        if (tag.sizes) attrs.push(`sizes="${this.escapeHtml(tag.sizes)}"`);
        if (tag.color) attrs.push(`color="${this.escapeHtml(tag.color)}"`);
        if (tag.as) attrs.push(`as="${this.escapeHtml(tag.as)}"`);
        if (tag.crossorigin) attrs.push(`crossorigin="${this.escapeHtml(tag.crossorigin)}"`);
        
        return `<link ${attrs.join(' ')} />`;
      }),
      structuredData: seo.structuredData.length > 0 ? 
        `<script type="application/ld+json">${JSON.stringify(seo.structuredData)}</script>` : '',
    };
  }

  // Bulk generate SEO for multiple pages
  async generateBulkSEO(pages: Array<{
    path: string;
    config: SEOConfig;
  }>) {
    const results = [];

    for (const page of pages) {
      const seo = this.generateSSRMetadata(page.config, page.path);
      results.push({
        path: page.path,
        seo,
      });
    }

    return results;
  }

  // Analyze directory for SEO opportunities
  async analyzeDirectory(dirPath: string) {
    const files = await this.walkDirectory(dirPath);
    const htmlFiles = files.filter(file => file.endsWith('.html'));
    
    const analysis = [];

    for (const file of htmlFiles) {
      const content = await fs.readFile(file, 'utf-8');
      const fileAnalysis = this.analyzeHTML(content, file);
      analysis.push(fileAnalysis);
    }

    return analysis;
  }

  // Extract URLs from a directory (for sitemap generation)
  async extractURLsFromDirectory(dirPath: string, baseUrl: string) {
    const files = await this.walkDirectory(dirPath);
    const htmlFiles = files.filter(file => file.endsWith('.html'));
    
    return htmlFiles.map(file => {
      const relativePath = path.relative(dirPath, file);
      let url = relativePath.replace(/\.html$/, '');
      
      // Handle index files
      if (url.endsWith('/index') || url === 'index') {
        url = url.replace('/index', '') || '/';
      }
      
      // Ensure leading slash
      if (!url.startsWith('/')) {
        url = '/' + url;
      }
      
      return url;
    });
  }

  private async walkDirectory(dir: string): Promise<string[]> {
    const files: string[] = [];
    
    const entries = await fs.readdir(dir, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      
      if (entry.isDirectory() && !entry.name.startsWith('.')) {
        const subFiles = await this.walkDirectory(fullPath);
        files.push(...subFiles);
      } else {
        files.push(fullPath);
      }
    }
    
    return files;
  }

  private analyzeHTML(content: string, filePath: string) {
    const analysis = {
      file: filePath,
      title: this.extractTitle(content),
      description: this.extractMetaContent(content, 'description'),
      canonical: this.extractCanonical(content),
      robots: this.extractMetaContent(content, 'robots'),
      openGraph: {
        title: this.extractMetaContent(content, 'og:title', 'property'),
        description: this.extractMetaContent(content, 'og:description', 'property'),
        image: this.extractMetaContent(content, 'og:image', 'property'),
      },
      structuredData: this.extractStructuredData(content),
      issues: [] as string[],
    };

    // Check for issues
    if (!analysis.title) analysis.issues.push('Missing title');
    if (!analysis.description) analysis.issues.push('Missing meta description');
    if (!analysis.canonical) analysis.issues.push('Missing canonical URL');
    if (!analysis.openGraph.title) analysis.issues.push('Missing Open Graph title');
    if (!analysis.openGraph.image) analysis.issues.push('Missing Open Graph image');

    return analysis;
  }

  private extractTitle(content: string): string | null {
    const match = content.match(/<title[^>]*>(.*?)<\/title>/i);
    return match?.[1] ? match[1].trim() : null;
  }

  private extractMetaContent(content: string, name: string, attribute: string = 'name'): string | null {
    const regex = new RegExp(`<meta[^>]*${attribute}=["']${name}["'][^>]*content=["']([^"']*)["'][^>]*>`, 'i');
    const match = content.match(regex);
    return match?.[1] ?? null;
  }

  private extractCanonical(content: string): string | null {
    const match = content.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["'][^>]*>/i);
    return match?.[1] ?? null;
  }

  private extractStructuredData(content: string): any[] {
    const matches = content.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>(.*?)<\/script>/gis);
    if (!matches) return [];

    const structuredData = [];
    for (const match of matches) {
      try {
        const jsonMatch = match.match(/>(.*?)</s);
        if (jsonMatch?.[1]) {
          const data = JSON.parse(jsonMatch[1]);
          structuredData.push(data);
        }
      } catch {
        // Invalid JSON, skip
      }
    }

    return structuredData;
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
  }
}

// Express.js middleware
export function createExpressSEOMiddleware(config: SEOConfig) {
  const nodeGenerator = new NodeSEOGenerator();

  return (req: any, res: any, next: any) => {
    const seo = nodeGenerator.generateSSRMetadata(config, req.path);
    
    // Add SEO data to res.locals for template engines
    res.locals.seo = seo;
    res.locals.seoTitle = seo.title;
    res.locals.seoMetaTags = seo.metaTags.join('\n');
    res.locals.seoLinkTags = seo.linkTags.join('\n');
    res.locals.seoStructuredData = seo.structuredData;
    
    next();
  };
}

export default NodeSEOGenerator;