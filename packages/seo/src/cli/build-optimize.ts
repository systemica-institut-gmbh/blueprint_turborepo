import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';

interface BuildOptimizeOptions {
  dir: string;
  config: string;
  analyzeBundle?: boolean;
}

interface OptimizationResult {
  sitemapsGenerated: number;
  robotsOptimized: boolean;
  metaTagsOptimized: number;
  imagesOptimized: number;
  bundleSize: {
    total: number;
    seoRelated: number;
    suggestions: string[];
  };
  performance: {
    staticAssets: number;
    cachedAssets: number;
    compressedAssets: number;
  };
  seoIssues: Array<{
    type: 'error' | 'warning' | 'info';
    message: string;
    file?: string;
  }>;
}

export async function buildOptimizeCommand(options: BuildOptimizeOptions) {
  try {
    console.log(chalk.blue('🚀 Optimizing build for SEO...'));
    console.log(chalk.gray(`📁 Build directory: ${options.dir}`));

    // Check if build directory exists
    const buildExists = await checkBuildDirectory(options.dir);
    if (!buildExists) {
      throw new Error(`Build directory not found: ${options.dir}`);
    }

    const result: OptimizationResult = {
      sitemapsGenerated: 0,
      robotsOptimized: false,
      metaTagsOptimized: 0,
      imagesOptimized: 0,
      bundleSize: {
        total: 0,
        seoRelated: 0,
        suggestions: [],
      },
      performance: {
        staticAssets: 0,
        cachedAssets: 0,
        compressedAssets: 0,
      },
      seoIssues: [],
    };

    // Optimize static files
    await optimizeStaticFiles(options.dir, result);

    // Optimize HTML files
    await optimizeHTMLFiles(options.dir, result);

    // Optimize images
    await optimizeImages(options.dir, result);

    // Analyze performance
    await analyzePerformance(options.dir, result);

    // Analyze bundle if requested
    if (options.analyzeBundle) {
      await analyzeBundleSize(options.dir, result);
    }

    // Check Next.js specific optimizations
    await checkNextjsOptimizations(options.dir, result);

    // Generate cache headers analysis
    await analyzeCacheHeaders(options.dir, result);

    // Check for SEO configuration
    await checkSEOConfiguration(options.config, result);

    // Generate report
    generateOptimizationReport(result);

    console.log(chalk.green('🎉 Build optimization completed!'));

    // Exit with error code if critical issues found
    const criticalIssues = result.seoIssues.filter(issue => issue.type === 'error');
    if (criticalIssues.length > 0) {
      console.log(chalk.red(`\n❌ Found ${criticalIssues.length} critical SEO issues`));
      process.exit(1);
    }

  } catch (error) {
    console.error(chalk.red('❌ Error optimizing build:'), error);
    process.exit(1);
  }
}

async function checkBuildDirectory(buildDir: string): Promise<boolean> {
  try {
    const stats = await fs.stat(buildDir);
    return stats.isDirectory();
  } catch {
    return false;
  }
}

async function optimizeStaticFiles(buildDir: string, result: OptimizationResult) {
  console.log(chalk.blue('📄 Optimizing static files...'));

  // Check for sitemaps in public directory
  const publicDir = path.join(process.cwd(), 'public');
  
  try {
    const publicFiles: string[] = await fs.readdir(publicDir).catch(() => []);
    const sitemapFiles = publicFiles.filter(file => 
      file.includes('sitemap') && (file.endsWith('.xml') || file.endsWith('.txt'))
    );
    
    if (sitemapFiles.length > 0) {
      result.sitemapsGenerated = sitemapFiles.length;
      console.log(chalk.green(`  ✅ Found ${sitemapFiles.length} sitemap files: ${sitemapFiles.join(', ')}`));
      
      // Validate sitemap files
      for (const sitemapFile of sitemapFiles.filter(f => f.endsWith('.xml'))) {
        const sitemapPath = path.join(publicDir, sitemapFile);
        const isValid = await validateSitemapFile(sitemapPath);
        if (!isValid) {
          result.seoIssues.push({
            type: 'warning',
            message: `Sitemap file may have issues: ${sitemapFile}`,
            file: sitemapPath,
          });
        }
      }
    } else {
      result.seoIssues.push({
        type: 'error',
        message: 'No sitemap files found. Generate with: npx @yourorg/seo generate-sitemap',
      });
    }

    // Check for robots.txt
    const robotsExists = publicFiles.includes('robots.txt');
    if (robotsExists) {
      result.robotsOptimized = true;
      console.log(chalk.green('  ✅ robots.txt found'));
      
      // Validate robots.txt
      const robotsPath = path.join(publicDir, 'robots.txt');
      const robotsValid = await validateRobotsFile(robotsPath);
      if (!robotsValid) {
        result.seoIssues.push({
          type: 'warning',
          message: 'robots.txt may have formatting issues',
          file: robotsPath,
        });
      }
    } else {
      result.seoIssues.push({
        type: 'warning',
        message: 'No robots.txt found. Consider adding one to control crawler access',
      });
    }

    // Check for essential SEO files
    const essentialFiles = ['favicon.ico', 'site.webmanifest'];
    const missingFiles = essentialFiles.filter(file => !publicFiles.includes(file));
    
    if (missingFiles.length > 0) {
      result.seoIssues.push({
        type: 'info',
        message: `Missing recommended files: ${missingFiles.join(', ')}`,
      });
    }

  } catch (error) {
    result.seoIssues.push({
      type: 'warning',
      message: 'Could not analyze static files directory',
    });
  }
}

async function optimizeHTMLFiles(buildDir: string, result: OptimizationResult) {
  console.log(chalk.blue('🔍 Analyzing HTML files...'));

  try {
    const htmlFiles = await findHTMLFiles(buildDir);
    
    let totalOptimized = 0;
    let totalIssues = 0;

    for (const htmlFile of htmlFiles) {
      const analysis = await analyzeHTMLFile(htmlFile);
      
      if (analysis.isOptimized) {
        totalOptimized++;
      }
      
      if (analysis.issues.length > 0) {
        totalIssues += analysis.issues.length;
        result.seoIssues.push(...analysis.issues.map(issue => ({
          type: issue.type as 'error' | 'warning' | 'info',
          message: issue.message,
          file: htmlFile,
        })));
      }
    }

    result.metaTagsOptimized = totalOptimized;
    console.log(chalk.green(`  ✅ Analyzed ${htmlFiles.length} HTML files`));
    
    if (totalOptimized > 0) {
      console.log(chalk.green(`  ✅ ${totalOptimized} files have good SEO meta tags`));
    }
    
    if (totalIssues > 0) {
      console.log(chalk.yellow(`  ⚠️  Found ${totalIssues} SEO issues across HTML files`));
    }

  } catch (error) {
    result.seoIssues.push({
      type: 'warning',
      message: 'Could not analyze HTML files',
    });
  }
}

async function findHTMLFiles(dir: string): Promise<string[]> {
  const files: string[] = [];
  
  async function walk(currentDir: string) {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      
      if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
        await walk(fullPath);
      } else if (entry.name.endsWith('.html')) {
        files.push(fullPath);
      }
    }
  }
  
  await walk(dir);
  return files;
}

async function analyzeHTMLFile(filePath: string) {
  const issues: Array<{
    type: 'error' | 'warning' | 'info';
    message: string;
  }> = [];

  try {
    const content = await fs.readFile(filePath, 'utf-8');
    
    // Check for essential SEO elements
    const hasTitle = content.includes('<title>') && !content.includes('<title></title>');
    const hasDescription = content.includes('name="description"');
    const hasCanonical = content.includes('rel="canonical"');
    const hasOGTitle = content.includes('property="og:title"');
    const hasOGDescription = content.includes('property="og:description"');
    const hasOGImage = content.includes('property="og:image"');
    const hasViewport = content.includes('name="viewport"');
    const hasLang = content.includes('<html') && content.includes('lang=');

    // Critical issues
    if (!hasTitle) {
      issues.push({
        type: 'error',
        message: 'Missing page title',
      });
    }

    if (!hasDescription) {
      issues.push({
        type: 'error',
        message: 'Missing meta description',
      });
    }

    if (!hasViewport) {
      issues.push({
        type: 'error',
        message: 'Missing viewport meta tag',
      });
    }

    if (!hasLang) {
      issues.push({
        type: 'warning',
        message: 'Missing lang attribute on html element',
      });
    }

    // SEO recommendations
    if (!hasCanonical) {
      issues.push({
        type: 'warning',
        message: 'Missing canonical URL',
      });
    }

    if (!hasOGTitle) {
      issues.push({
        type: 'info',
        message: 'Missing Open Graph title',
      });
    }

    if (!hasOGDescription) {
      issues.push({
        type: 'info',
        message: 'Missing Open Graph description',
      });
    }

    if (!hasOGImage) {
      issues.push({
        type: 'info',
        message: 'Missing Open Graph image',
      });
    }

    // Check for multiple H1 tags
    const h1Matches = content.match(/<h1[^>]*>/gi);
    if (h1Matches && h1Matches.length > 1) {
      issues.push({
        type: 'warning',
        message: `Multiple H1 tags found (${h1Matches.length})`,
      });
    } else if (!h1Matches) {
      issues.push({
        type: 'warning',
        message: 'No H1 tag found',
      });
    }

    // Check title length
    const titleMatch = content.match(/<title[^>]*>([^<]*)<\/title>/i);
    if (titleMatch?.[1]) {
      const titleLength = titleMatch[1].length;
      if (titleLength > 60) {
        issues.push({
          type: 'warning',
          message: `Title too long (${titleLength} characters, should be ≤60)`,
        });
      }
    }

    // Check meta description length
    const descMatch = content.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i);
    if (descMatch?.[1]) {
      const descLength = descMatch[1].length;
      if (descLength > 160) {
        issues.push({
          type: 'warning',
          message: `Meta description too long (${descLength} characters, should be ≤160)`,
        });
      }
    }

    const isOptimized = hasTitle && hasDescription && hasViewport && issues.filter(i => i.type === 'error').length === 0;

    return { isOptimized, issues };
  } catch {
    return { 
      isOptimized: false, 
      issues: [{
        type: 'error',
        message: 'Could not read or parse HTML file',
      }]
    };
  }
}

async function optimizeImages(buildDir: string, result: OptimizationResult) {
  console.log(chalk.blue('🖼️  Analyzing images...'));

  try {
    const imageFiles = await findImageFiles(buildDir);
    const optimizedImages = await analyzeImageOptimization(imageFiles);
    
    result.imagesOptimized = optimizedImages.optimized;
    console.log(chalk.green(`  ✅ Found ${imageFiles.length} images`));
    
    if (optimizedImages.optimized > 0) {
      console.log(chalk.green(`  ✅ ${optimizedImages.optimized} images are web-optimized`));
    }

    if (optimizedImages.large.length > 0) {
      result.seoIssues.push({
        type: 'warning',
        message: `${optimizedImages.large.length} images are large (>1MB) and may impact performance`,
      });
    }

    if (optimizedImages.unoptimized.length > 0) {
      result.seoIssues.push({
        type: 'info',
        message: `${optimizedImages.unoptimized.length} images could be optimized with modern formats (WebP/AVIF)`,
      });
    }

    // Check for common SEO images
    const publicDir = path.join(process.cwd(), 'public');
    try {
      const publicFiles = await fs.readdir(publicDir);
      const seoImages = {
        'favicon.ico': publicFiles.includes('favicon.ico'),
        'favicon.svg': publicFiles.includes('favicon.svg'),
        'apple-touch-icon.png': publicFiles.includes('apple-touch-icon.png'),
        'og-image.jpg': publicFiles.includes('og-image.jpg') || publicFiles.includes('og-image.png'),
      };
      
      const foundSEOImages = Object.entries(seoImages).filter(([_, found]) => found);
      if (foundSEOImages.length > 0) {
        console.log(chalk.green(`  ✅ Found SEO images: ${foundSEOImages.map(([name]) => name).join(', ')}`));
      }

      const missingSEOImages = Object.entries(seoImages).filter(([_, found]) => !found);
      if (missingSEOImages.length > 0) {
        result.seoIssues.push({
          type: 'info',
          message: `Missing recommended SEO images: ${missingSEOImages.map(([name]) => name).join(', ')}`,
        });
      }
      
    } catch {
      // Ignore if public directory doesn't exist
    }

  } catch (error) {
    result.seoIssues.push({
      type: 'warning',
      message: 'Could not analyze images',
    });
  }
}

async function findImageFiles(dir: string): Promise<string[]> {
  const files: string[] = [];
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.svg', '.gif'];
  
  async function walk(currentDir: string) {
    try {
      const entries = await fs.readdir(currentDir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(currentDir, entry.name);
        
        if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
          await walk(fullPath);
        } else if (imageExtensions.some(ext => entry.name.toLowerCase().endsWith(ext))) {
          files.push(fullPath);
        }
      }
    } catch {
      // Ignore directories we can't read
    }
  }
  
  await walk(dir);
  return files;
}

async function analyzeImageOptimization(imageFiles: string[]) {
  let optimizedCount = 0;
  const largeFiles: string[] = [];
  const unoptimizedFiles: string[] = [];
  
  for (const file of imageFiles) {
    try {
      const ext = path.extname(file).toLowerCase();
      const stats = await fs.stat(file);
      
      // Check file size
      if (stats.size > 1000000) { // > 1MB
        largeFiles.push(file);
      }
      
      // Check optimization
      if (ext === '.webp' || ext === '.avif') {
        optimizedCount++;
      } else if (ext === '.svg') {
        optimizedCount++; // SVGs are generally optimized
      } else if ((ext === '.jpg' || ext === '.jpeg' || ext === '.png') && stats.size < 500000) {
        optimizedCount++; // Consider reasonably sized images as optimized
      } else {
        unoptimizedFiles.push(file);
      }
    } catch {
      // Skip files we can't read
    }
  }
  
  return {
    optimized: optimizedCount,
    large: largeFiles,
    unoptimized: unoptimizedFiles,
  };
}

async function analyzePerformance(buildDir: string, result: OptimizationResult) {
  console.log(chalk.blue('⚡ Analyzing performance...'));

  try {
    // Count static assets
    const staticFiles = await findStaticAssets(buildDir);
    result.performance.staticAssets = staticFiles.length;

    // Check for compressed assets
    const compressedFiles = staticFiles.filter(file => 
      file.endsWith('.gz') || file.endsWith('.br')
    );
    result.performance.compressedAssets = compressedFiles.length;

    console.log(chalk.green(`  ✅ Found ${staticFiles.length} static assets`));
    
    if (compressedFiles.length > 0) {
      console.log(chalk.green(`  ✅ ${compressedFiles.length} assets are pre-compressed`));
    } else {
      result.seoIssues.push({
        type: 'info',
        message: 'Consider enabling compression (gzip/brotli) for static assets',
      });
    }

  } catch (error) {
    result.seoIssues.push({
      type: 'info',
      message: 'Could not analyze performance metrics',
    });
  }
}

async function findStaticAssets(dir: string): Promise<string[]> {
  const files: string[] = [];
  const assetExtensions = ['.js', '.css', '.jpg', '.jpeg', '.png', '.webp', '.avif', '.svg', '.woff', '.woff2', '.ttf'];
  
  async function walk(currentDir: string) {
    try {
      const entries = await fs.readdir(currentDir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(currentDir, entry.name);
        
        if (entry.isDirectory() && !entry.name.startsWith('.')) {
          await walk(fullPath);
        } else if (assetExtensions.some(ext => entry.name.toLowerCase().endsWith(ext))) {
          files.push(fullPath);
        }
      }
    } catch {
      // Ignore directories we can't read
    }
  }
  
  await walk(dir);
  return files;
}

async function analyzeBundleSize(buildDir: string, result: OptimizationResult) {
  console.log(chalk.blue('📦 Analyzing bundle size...'));

  try {
    // Look for Next.js build analysis
    const nextBuildDir = path.join(buildDir, 'static', 'chunks');
    const chunks = await findJSFiles(nextBuildDir);
    
    let totalSize = 0;
    let seoRelatedSize = 0;
    
    for (const chunk of chunks) {
      const stats = await fs.stat(chunk);
      totalSize += stats.size;
      
      // Check if chunk might contain SEO-related code
      try {
        const content = await fs.readFile(chunk, 'utf-8');
        if (content.includes('meta') || content.includes('og:') || content.includes('structured') || 
            content.includes('sitemap') || content.includes('robots')) {
          seoRelatedSize += stats.size;
        }
      } catch {
        // Can't read file, skip SEO analysis
      }
    }
    
    result.bundleSize.total = totalSize;
    result.bundleSize.seoRelated = seoRelatedSize;
    
    // Generate suggestions
    if (totalSize > 5000000) { // > 5MB
      result.bundleSize.suggestions.push('Bundle size is quite large (>5MB), consider code splitting');
    }
    
    if (totalSize > 1000000) { // > 1MB
      result.bundleSize.suggestions.push('Consider code splitting to reduce initial bundle size');
    }
    
    if (seoRelatedSize > 100000) { // > 100KB
      result.bundleSize.suggestions.push('SEO-related code is large, consider lazy loading non-critical SEO features');
    }

    // Check for source maps in production
    const sourceMaps = chunks.filter(chunk => chunk.endsWith('.map'));
    if (sourceMaps.length > 0) {
      result.seoIssues.push({
        type: 'warning',
        message: `Found ${sourceMaps.length} source map files in build - consider removing for production`,
      });
    }
    
    console.log(chalk.green(`  ✅ Total bundle size: ${formatBytes(totalSize)}`));
    console.log(chalk.blue(`  📊 SEO-related size: ${formatBytes(seoRelatedSize)}`));
    
  } catch (error) {
    result.seoIssues.push({
      type: 'info',
      message: 'Could not analyze bundle size',
    });
  }
}

async function checkNextjsOptimizations(buildDir: string, result: OptimizationResult) {
  console.log(chalk.blue('⚡ Checking Next.js optimizations...'));

  try {
    // Check for Next.js build manifest
    const buildManifestPath = path.join(buildDir, 'build-manifest.json');
    const buildManifestExists = await fs.access(buildManifestPath).then(() => true).catch(() => false);

    if (buildManifestExists) {
      console.log(chalk.green('  ✅ Next.js build detected'));
      
      // Check for optimized images
      const optimizedImagesDir = path.join(buildDir, 'static', 'media');
      const hasOptimizedImages = await fs.access(optimizedImagesDir).then(() => true).catch(() => false);
      
      if (hasOptimizedImages) {
        console.log(chalk.green('  ✅ Optimized images directory found'));
      }

      // Check for static optimization
      const serverDir = path.join(buildDir, 'server');
      const hasServerDir = await fs.access(serverDir).then(() => true).catch(() => false);
      
      if (hasServerDir) {
        console.log(chalk.green('  ✅ Server-side rendering configured'));
      }

    } else {
      result.seoIssues.push({
        type: 'info',
        message: 'Not a Next.js build or build manifest missing',
      });
    }

  } catch (error) {
    result.seoIssues.push({
      type: 'info',
      message: 'Could not analyze Next.js optimizations',
    });
  }
}

async function analyzeCacheHeaders(buildDir: string, result: OptimizationResult) {
  console.log(chalk.blue('🔄 Analyzing cache optimization...'));

  // Check for cache-related configurations
  const configFiles = [
    'next.config.js',
    'next.config.mjs',
    'vercel.json',
    'netlify.toml',
    '_headers',
  ];

  let foundCacheConfig = false;

  for (const configFile of configFiles) {
    const configPath = path.join(process.cwd(), configFile);
    const exists = await fs.access(configPath).then(() => true).catch(() => false);
    
    if (exists) {
      foundCacheConfig = true;
      console.log(chalk.green(`  ✅ Found cache configuration: ${configFile}`));
      break;
    }
  }

  if (!foundCacheConfig) {
    result.seoIssues.push({
      type: 'info',
      message: 'Consider adding cache headers configuration for better performance',
    });
  }
}

async function checkSEOConfiguration(configPath: string, result: OptimizationResult) {
  console.log(chalk.blue('⚙️  Checking SEO configuration...'));

  try {
    const configExists = await fs.access(configPath).then(() => true).catch(() => false);
    
    if (configExists) {
      console.log(chalk.green(`  ✅ SEO configuration found: ${configPath}`));
    } else {
      result.seoIssues.push({
        type: 'info',
        message: `SEO configuration not found at ${configPath}. Consider creating one for better SEO management`,
      });
    }

  } catch (error) {
    result.seoIssues.push({
      type: 'info',
      message: 'Could not check SEO configuration',
    });
  }
}

async function findJSFiles(dir: string): Promise<string[]> {
  const files: string[] = [];
  
  try {
    async function walk(currentDir: string) {
      const entries = await fs.readdir(currentDir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(currentDir, entry.name);
        
        if (entry.isDirectory()) {
          await walk(fullPath);
        } else if (entry.name.endsWith('.js') || entry.name.endsWith('.js.map')) {
          files.push(fullPath);
        }
      }
    }
    
    await walk(dir);
  } catch {
    // Directory doesn't exist or can't be read
  }
  
  return files;
}

async function validateSitemapFile(filePath: string): Promise<boolean> {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    
    // Basic XML validation
    const hasXmlDeclaration = content.includes('<?xml version="1.0"');
    const hasUrlset = content.includes('<urlset') || content.includes('<sitemapindex');
    const hasUrls = content.includes('<url>') || content.includes('<sitemap>');
    
    return hasXmlDeclaration && hasUrlset && hasUrls;
  } catch {
    return false;
  }
}

async function validateRobotsFile(filePath: string): Promise<boolean> {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    
    // Basic robots.txt validation
    const hasUserAgent = content.toLowerCase().includes('user-agent:');
    const hasDirective = content.toLowerCase().includes('disallow:') || 
                        content.toLowerCase().includes('allow:');
    
    return hasUserAgent && hasDirective;
  } catch {
    return false;
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function generateOptimizationReport(result: OptimizationResult) {
  console.log('\n' + chalk.bold.blue('📊 Build Optimization Report'));
  console.log('═'.repeat(60));
  
  // Overall health score
  const totalChecks = 10;
  let passedChecks = 0;
  
  if (result.sitemapsGenerated > 0) passedChecks++;
  if (result.robotsOptimized) passedChecks++;
  if (result.metaTagsOptimized > 0) passedChecks++;
  if (result.imagesOptimized > 0) passedChecks++;
  if (result.performance.staticAssets > 0) passedChecks++;
  if (result.bundleSize.total > 0) passedChecks++;
  if (result.seoIssues.filter(i => i.type === 'error').length === 0) passedChecks++;
  if (result.performance.compressedAssets > 0) passedChecks++;
  
  const score = Math.round((passedChecks / totalChecks) * 100);
  const scoreColor = score >= 90 ? 'green' : score >= 70 ? 'yellow' : 'red';
  
  console.log(chalk.bold(`🎯 Optimization Score: ${chalk[scoreColor](`${score}%`)} (${passedChecks}/${totalChecks} checks passed)`));
  
  // Static files
  console.log('\n' + chalk.bold('📄 Static Files:'));
  console.log(`  Sitemaps: ${result.sitemapsGenerated > 0 ? chalk.green(`${result.sitemapsGenerated} found`) : chalk.red('❌ None found')}`);
  console.log(`  Robots.txt: ${result.robotsOptimized ? chalk.green('✅ Present') : chalk.yellow('❌ Missing')}`);
  
  // HTML optimization
  console.log('\n' + chalk.bold('🔍 HTML Analysis:'));
  console.log(`  SEO-optimized pages: ${result.metaTagsOptimized > 0 ? chalk.green(`${result.metaTagsOptimized} pages`) : chalk.yellow('❌ None found')}`);
  
  // Images
  console.log('\n' + chalk.bold('🖼️  Images:'));
  console.log(`  Optimized images: ${result.imagesOptimized > 0 ? chalk.green(`${result.imagesOptimized} images`) : chalk.yellow('❌ None found')}`);
  
  // Performance
  console.log('\n' + chalk.bold('⚡ Performance:'));
  console.log(`  Static assets: ${result.performance.staticAssets > 0 ? chalk.green(`${result.performance.staticAssets} files`) : chalk.yellow('❌ None found')}`);
  console.log(`  Compressed assets: ${result.performance.compressedAssets > 0 ? chalk.green(`${result.performance.compressedAssets} files`) : chalk.yellow('❌ None found')}`);
  
  // Bundle analysis
  if (result.bundleSize.total > 0) {
    console.log('\n' + chalk.bold('📦 Bundle Analysis:'));
    console.log(`  Total size: ${chalk.blue(formatBytes(result.bundleSize.total))}`);
    console.log(`  SEO-related: ${chalk.blue(formatBytes(result.bundleSize.seoRelated))}`);
    
    if (result.bundleSize.suggestions.length > 0) {
      console.log('\n' + chalk.bold.yellow('💡 Bundle Suggestions:'));
      result.bundleSize.suggestions.forEach(suggestion => {
        console.log(`  • ${suggestion}`);
      });
    }
  }
  
  // SEO Issues
  if (result.seoIssues.length > 0) {
    const errors = result.seoIssues.filter(issue => issue.type === 'error');
    const warnings = result.seoIssues.filter(issue => issue.type === 'warning');
    const info = result.seoIssues.filter(issue => issue.type === 'info');
    
    console.log('\n' + chalk.bold('🚨 SEO Issues:'));
    
    if (errors.length > 0) {
      console.log(chalk.red.bold(`\n  ❌ Errors (${errors.length}):`));
      errors.forEach(issue => {
        console.log(chalk.red(`    • ${issue.message}`));
        if (issue.file) {
          console.log(chalk.gray(`      File: ${path.relative(process.cwd(), issue.file)}`));
        }
      });
    }
    
    if (warnings.length > 0) {
      console.log(chalk.yellow.bold(`\n  ⚠️  Warnings (${warnings.length}):`));
      warnings.forEach(issue => {
        console.log(chalk.yellow(`    • ${issue.message}`));
        if (issue.file) {
          console.log(chalk.gray(`      File: ${path.relative(process.cwd(), issue.file)}`));
        }
      });
    }
    
    if (info.length > 0) {
      console.log(chalk.blue.bold(`\n  💡 Info (${info.length}):`));
      info.forEach(issue => {
        console.log(chalk.blue(`    • ${issue.message}`));
        if (issue.file) {
          console.log(chalk.gray(`      File: ${path.relative(process.cwd(), issue.file)}`));
        }
      });
    }
  }
  
  // Overall recommendations
  console.log('\n' + chalk.bold.yellow('🎯 Priority Actions:'));
  
  const criticalActions: string[] = [];
  const recommendedActions: string[] = [];
  
  if (result.sitemapsGenerated === 0) {
    criticalActions.push('Generate XML sitemaps: npx @yourorg/seo generate-sitemap');
  }
  
  if (!result.robotsOptimized) {
    criticalActions.push('Add robots.txt file to control search engine crawling');
  }
  
  const criticalIssues = result.seoIssues.filter(issue => issue.type === 'error');
  if (criticalIssues.length > 0) {
    criticalActions.push(`Fix ${criticalIssues.length} critical SEO errors in HTML files`);
  }
  
  if (result.metaTagsOptimized === 0) {
    recommendedActions.push('Ensure all pages have proper meta tags (title, description, canonical)');
  }
  
  if (result.imagesOptimized === 0) {
    recommendedActions.push('Optimize images for web (use WebP/AVIF, compress large files)');
  }
  
  if (result.performance.compressedAssets === 0 && result.performance.staticAssets > 0) {
    recommendedActions.push('Enable compression (gzip/brotli) for static assets');
  }
  
  if (result.bundleSize.total > 1000000) {
    recommendedActions.push('Consider code splitting to reduce bundle size');
  }
  
  // Display actions
  if (criticalActions.length > 0) {
    console.log(chalk.red.bold('\n  🚨 Critical (Fix Immediately):'));
    criticalActions.forEach((action, index) => {
      console.log(chalk.red(`    ${index + 1}. ${action}`));
    });
  }
  
  if (recommendedActions.length > 0) {
    console.log(chalk.yellow.bold('\n  ⚡ Recommended:'));
    recommendedActions.forEach((action, index) => {
      console.log(chalk.yellow(`    ${index + 1}. ${action}`));
    });
  }
  
  if (criticalActions.length === 0 && recommendedActions.length === 0) {
    console.log(chalk.green('  🎉 Your build is well optimized for SEO!'));
  }
  
  // Performance tips
  console.log('\n' + chalk.bold.blue('⚡ Performance Best Practices:'));
  console.log('  • Use next/image for automatic image optimization');
  console.log('  • Add preload hints for critical resources');
  console.log('  • Implement lazy loading for below-the-fold content');
  console.log('  • Use CDN for static assets distribution');
  console.log('  • Enable compression (gzip/brotli) on your server');
  console.log('  • Minimize unused CSS and JavaScript');
  console.log('  • Optimize web fonts with font-display: swap');
  
  // SEO best practices
  console.log('\n' + chalk.bold.green('🔍 SEO Best Practices:'));
  console.log('  • Ensure unique titles and descriptions for each page');
  console.log('  • Use semantic HTML structure (headings hierarchy)');
  console.log('  • Add structured data (JSON-LD) for rich snippets');
  console.log('  • Optimize images with descriptive alt text');
  console.log('  • Create XML sitemaps and update them regularly');
  console.log('  • Use canonical URLs to prevent duplicate content');
  console.log('  • Implement proper internal linking strategy');
  
  // Next steps
  console.log('\n' + chalk.bold.magenta('🚀 Next Steps:'));
  console.log('  • Run SEO analysis: npx @yourorg/seo analyze --url <your-site>');
  console.log('  • Generate sitemaps: npx @yourorg/seo generate-sitemap');
  console.log('  • Monitor Core Web Vitals using Google PageSpeed Insights');
  console.log('  • Test mobile-friendliness with Google Mobile-Friendly Test');
  console.log('  • Validate structured data with Google Rich Results Test');
  
  // Summary
  console.log('\n' + chalk.bold('📋 Summary:'));
  const totalIssues = result.seoIssues.length;
  const errorCount = result.seoIssues.filter(i => i.type === 'error').length;
  const warningCount = result.seoIssues.filter(i => i.type === 'warning').length;
  
  if (totalIssues === 0) {
    console.log(chalk.green('  🎉 No SEO issues found! Your build is well optimized.'));
  } else {
    console.log(`  📊 Found ${totalIssues} total issues:`);
    if (errorCount > 0) console.log(chalk.red(`      • ${errorCount} errors (critical)`));
    if (warningCount > 0) console.log(chalk.yellow(`      • ${warningCount} warnings`));
    const infoCount = totalIssues - errorCount - warningCount;
    if (infoCount > 0) console.log(chalk.blue(`      • ${infoCount} suggestions`));
  }
  
  if (result.bundleSize.total > 0) {
    const bundleSizeStatus = result.bundleSize.total > 5000000 ? 'large' : 
                           result.bundleSize.total > 1000000 ? 'medium' : 'good';
    const bundleColor = bundleSizeStatus === 'large' ? 'red' : 
                       bundleSizeStatus === 'medium' ? 'yellow' : 'green';
    
    console.log(`  📦 Bundle size: ${chalk[bundleColor](formatBytes(result.bundleSize.total))} (${bundleSizeStatus})`);
  }
  
  console.log(`  ⚡ Performance assets: ${result.performance.staticAssets} total, ${result.performance.compressedAssets} compressed`);
  
  // Final recommendation based on score
  if (score >= 90) {
    console.log('\n' + chalk.green.bold('🏆 Excellent! Your build is well optimized for SEO and performance.'));
  } else if (score >= 70) {
    console.log('\n' + chalk.yellow.bold('👍 Good progress! Address the issues above for even better SEO.'));
  } else {
    console.log('\n' + chalk.red.bold('🔧 Your build needs optimization. Focus on critical issues first.'));
  }
}