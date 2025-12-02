import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import { SitemapGenerator } from '../static/sitemap';
import type { SitemapConfig } from '../types';

interface GenerateSitemapOptions {
  config: string;
  output: string;
  url?: string;
  dryRun?: boolean;
}

export async function generateSitemapCommand(options: GenerateSitemapOptions) {
  try {
    console.log(chalk.blue('🗺️  Generating sitemap...'));

    // Load configuration
    const config = await loadConfig(options.config);
    
    // Override base URL if provided
    if (options.url) {
      config.baseUrl = options.url;
    }

    // Validate configuration
    if (!config.baseUrl) {
      throw new Error('Base URL is required. Provide it via --url option or in config file.');
    }

    console.log(chalk.gray(`📍 Base URL: ${config.baseUrl}`));
    console.log(chalk.gray(`📁 Output: ${options.output}`));

    // Discover URLs
    const urls = await discoverUrls(config);
    console.log(chalk.green(`🔍 Found ${urls.length} URLs`));

    // Ensure we have at least some URLs
    const finalUrls = urls.length > 0 ? urls : ['/'];

    // Generate sitemap
    const sitemapGenerator = SitemapGenerator.getInstance();
    
    // Split large sitemaps
    const urlChunks = sitemapGenerator.splitSitemap(finalUrls, 50000);
    
    if (urlChunks.length > 1) {
      console.log(chalk.yellow(`📊 Splitting into ${urlChunks.length} sitemap files`));
      
      // Generate sitemap index
      const sitemaps = urlChunks.map((_, index) => ({
        loc: `${config.baseUrl}/sitemap-${index}.xml`,
        lastmod: new Date().toISOString().split('T')[0],
      }));
      
      const sitemapIndex = sitemapGenerator.generateSitemapIndex(sitemaps);
      
      if (!options.dryRun) {
        await fs.mkdir(options.output, { recursive: true });
        await fs.writeFile(path.join(options.output, 'sitemap.xml'), sitemapIndex);
        console.log(chalk.green('✅ Generated sitemap index'));
      }
      
      // Generate individual sitemaps
      for (let i = 0; i < urlChunks.length; i++) {
        const chunk = urlChunks[i] ?? [];
        const sitemap = sitemapGenerator.generateSitemap(chunk, config);
        
        if (!options.dryRun) {
          await fs.writeFile(path.join(options.output, `sitemap-${i}.xml`), sitemap);
        }
        console.log(chalk.green(`✅ Generated sitemap-${i}.xml (${chunk.length} URLs)`));
      }
    } else {
      // Single sitemap
      const sitemap = sitemapGenerator.generateSitemap(finalUrls, config);
      
      if (!options.dryRun) {
        await fs.mkdir(options.output, { recursive: true });
        await fs.writeFile(path.join(options.output, 'sitemap.xml'), sitemap);
      }
      console.log(chalk.green('✅ Generated sitemap.xml'));
    }

    // Generate robots.txt
    if (config.generateRobotsTxt) {
      const robotsTxt = sitemapGenerator.generateRobotsTxt({
        ...config,
        disallow: config.excludePaths ?? [],
      });
      
      if (!options.dryRun) {
        await fs.writeFile(path.join(options.output, 'robots.txt'), robotsTxt);
      }
      console.log(chalk.green('✅ Generated robots.txt'));
    }

    if (options.dryRun) {
      console.log(chalk.yellow('🏁 Dry run completed - no files were written'));
    } else {
      console.log(chalk.green('🎉 Sitemap generation completed successfully!'));
    }

  } catch (error) {
    console.error(chalk.red('❌ Error generating sitemap:'), error);
    throw error;
  }
}

async function loadConfig(configPath: string): Promise<SitemapConfig> {
  try {
    const fullPath = path.resolve(configPath);
    
    // Check if file exists
    try {
      await fs.access(fullPath);
    } catch {
      throw new Error(`Configuration file not found: ${configPath}`);
    }

    // Import configuration - handle both ESM and CommonJS
    let config: any;
    try {
      // Try dynamic import first (ESM)
      config = await import(fullPath);
    } catch {
      // Fallback to require for CommonJS
      delete require.cache[fullPath];
      config = require(fullPath);
    }

    // Extract sitemap config from various possible structures
    return config.default?.sitemap || 
           config.sitemap || 
           config.default || 
           config || 
           {};
  } catch (error) {
    if (error instanceof Error && error.message.includes('not found')) {
      throw error;
    }
    throw new Error(`Failed to load configuration: ${error}`);
  }
}

async function discoverUrls(config: SitemapConfig): Promise<string[]> {
  const urls: string[] = [];

  // Add included paths first
  if (config.includePaths?.length) {
    urls.push(...config.includePaths);
  }

  // Only try auto-discovery if no explicit paths were provided
  if (urls.length === 0) {
    // Try to discover URLs from Next.js pages
    try {
      const nextUrls = await discoverNextjsUrls();
      urls.push(...nextUrls);
    } catch (error) {
      console.log(chalk.yellow('⚠️  Could not discover Next.js URLs'));
    }

    // Try to discover URLs from file system (for static sites)
    if (urls.length === 0) {
      try {
        const staticUrls = await discoverStaticUrls();
        urls.push(...staticUrls);
      } catch (error) {
        console.log(chalk.yellow('⚠️  Could not discover static URLs'));
      }
    }
  }

  // Remove duplicates and sort
  const uniqueUrls = [...new Set(urls)].sort();

  return uniqueUrls;
}

async function discoverStaticUrls(): Promise<string[]> {
  const urls: string[] = [];
  const pagesDir = path.resolve('pages');
  
  try {
    await fs.access(pagesDir);
    const files = await walkDirectory(pagesDir);
    
    for (const file of files) {
      if (file.endsWith('.tsx') || file.endsWith('.ts') || file.endsWith('.jsx') || file.endsWith('.js')) {
        let url = file
          .replace(pagesDir, '')
          .replace(/\.(tsx?|jsx?)$/, '')
          .replace(/\/index$/, '')
          .replace(/\\/g, '/'); // Handle Windows paths
        
        if (!url.startsWith('/')) {
          url = '/' + url;
        }
        
        // Skip special Next.js files
        if (!url.includes('/_') && !url.includes('/api/')) {
          urls.push(url === '' ? '/' : url);
        }
      }
    }
  } catch (error) {
    // Pages directory doesn't exist
  }
  
  return urls;
}

async function discoverNextjsUrls(): Promise<string[]> {
  const urls: string[] = [];
  
  // Try App Router first
  const appDir = path.resolve('app');
  try {
    await fs.access(appDir);
    const files = await walkDirectory(appDir);
    
    for (const file of files) {
      if (file.endsWith('page.tsx') || file.endsWith('page.ts') || file.endsWith('page.jsx') || file.endsWith('page.js')) {
        let url = path.dirname(file)
          .replace(appDir, '')
          .replace(/\\/g, '/'); // Handle Windows paths
        
        if (!url.startsWith('/')) {
          url = '/' + url;
        }
        
        // Skip special Next.js routes
        if (!url.includes('/_') && !url.includes('/api/')) {
          urls.push(url === '/' ? '/' : url);
        }
      }
    }
  } catch (error) {
    // App directory doesn't exist, try pages
  }
  
  // Fallback to Pages Router
  if (urls.length === 0) {
    return discoverStaticUrls();
  }
  
  return urls;
}

async function walkDirectory(dir: string): Promise<string[]> {
  const files: string[] = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    
    if (entry.isDirectory()) {
      const subFiles = await walkDirectory(fullPath);
      files.push(...subFiles);
    } else {
      files.push(fullPath);
    }
  }
  
  return files;
}