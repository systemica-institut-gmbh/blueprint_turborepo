import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import type { SEOAnalysis, SEOIssue, SEORecommendation } from '../types';

interface AnalyzeOptions {
  url?: string;
  config: string;
  output?: string;
  format: 'json' | 'html' | 'console';
}

interface PageAnalysis {
  url: string;
  title?: string;
  description?: string;
  canonical?: string;
  robots?: string;
  openGraph: {
    title?: string;
    description?: string;
    image?: string;
    type?: string;
  };
  twitter: {
    card?: string;
    title?: string;
    description?: string;
    image?: string;
  };
  structuredData: any[];
  performance: {
    titleLength: number;
    descriptionLength: number;
    h1Count: number;
    imageCount: number;
    internalLinks: number;
    externalLinks: number;
  };
}

export async function analyzeCommand(options: AnalyzeOptions) {
  try {
    console.log(chalk.blue('🔍 Analyzing SEO...'));

    if (!options.url) {
      throw new Error('URL is required for analysis. Use --url option.');
    }

    const targetUrl = options.url;

    console.log(chalk.gray(`🌐 Analyzing: ${targetUrl}`));

    // Analyze the page
    const pageAnalysis = await analyzePage(targetUrl);
    const seoAnalysis = generateSEOAnalysis(pageAnalysis);

    // Output results
    switch (options.format) {
      case 'json':
        await outputJSON(seoAnalysis, options.output);
        break;
      case 'html':
        await outputHTML(seoAnalysis, pageAnalysis, options.output ?? 'seo-report.html');
        break;
      case 'console':
      default:
        outputConsole(seoAnalysis, pageAnalysis);
        break;
    }

    console.log(chalk.green('🎉 SEO analysis completed!'));

  } catch (error) {
    console.error(chalk.red('❌ Error analyzing SEO:'), error);
    process.exit(1);
  }
}

async function analyzePage(url: string): Promise<PageAnalysis> {
  try {
    // In a real implementation, you'd use a headless browser or HTTP client
    // For this example, we'll simulate the analysis
    const response = await fetch(url);
    const html = await response.text();

    return parseHTML(html, url);
  } catch (error) {
    throw new Error(`Failed to fetch page: ${error}`);
  }
}

function parseHTML(html: string, url: string): PageAnalysis {
  // Simple HTML parsing - in production, use a proper HTML parser like cheerio
  const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1] : undefined;

  const descriptionMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i);
  const description = descriptionMatch ? descriptionMatch[1] : undefined;

  const canonicalMatch = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["'][^>]*>/i);
  const canonical = canonicalMatch ? canonicalMatch[1] : undefined;

  const robotsMatch = html.match(/<meta[^>]*name=["']robots["'][^>]*content=["']([^"']*)["'][^>]*>/i);
  const robots = robotsMatch ? robotsMatch[1] : undefined;

  // Open Graph
  const ogTitleMatch = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["'][^>]*>/i);
  const ogDescriptionMatch = html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["'][^>]*>/i);
  const ogImageMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["'][^>]*>/i);
  const ogTypeMatch = html.match(/<meta[^>]*property=["']og:type["'][^>]*content=["']([^"']*)["'][^>]*>/i);

  // Twitter
  const twitterCardMatch = html.match(/<meta[^>]*name=["']twitter:card["'][^>]*content=["']([^"']*)["'][^>]*>/i);
  const twitterTitleMatch = html.match(/<meta[^>]*name=["']twitter:title["'][^>]*content=["']([^"']*)["'][^>]*>/i);
  const twitterDescriptionMatch = html.match(/<meta[^>]*name=["']twitter:description["'][^>]*content=["']([^"']*)["'][^>]*>/i);
  const twitterImageMatch = html.match(/<meta[^>]*name=["']twitter:image["'][^>]*content=["']([^"']*)["'][^>]*>/i);

  // Structured Data
  const structuredDataMatches = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>(.*?)<\/script>/gi) || [];
  const structuredData = structuredDataMatches
    .map(match => {
      try {
        const jsonMatch = match.match(/>(.*?)</s);
        if (!jsonMatch?.[1]) {
          return null;
        }
        return JSON.parse(jsonMatch[1]);
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  // Performance metrics
  const h1Matches = html.match(/<h1[^>]*>/gi) || [];
  const imgMatches = html.match(/<img[^>]*>/gi) || [];
  const internalLinkMatches = html.match(/<a[^>]*href=["'][^"']*["'][^>]*>/gi) || [];
  const externalLinkMatches = html.match(/<a[^>]*href=["']https?:\/\/[^"']*["'][^>]*>/gi) || [];

  return {
    url,
    title,
    description,
    canonical,
    robots,
    openGraph: {
      title: ogTitleMatch ? ogTitleMatch[1] : undefined,
      description: ogDescriptionMatch ? ogDescriptionMatch[1] : undefined,
      image: ogImageMatch ? ogImageMatch[1] : undefined,
      type: ogTypeMatch ? ogTypeMatch[1] : undefined,
    },
    twitter: {
      card: twitterCardMatch ? twitterCardMatch[1] : undefined,
      title: twitterTitleMatch ? twitterTitleMatch[1] : undefined,
      description: twitterDescriptionMatch ? twitterDescriptionMatch[1] : undefined,
      image: twitterImageMatch ? twitterImageMatch[1] : undefined,
    },
    structuredData,
    performance: {
      titleLength: title ? title.length : 0,
      descriptionLength: description ? description.length : 0,
      h1Count: h1Matches.length,
      imageCount: imgMatches.length,
      internalLinks: internalLinkMatches.length - externalLinkMatches.length,
      externalLinks: externalLinkMatches.length,
    },
  };
}

function generateSEOAnalysis(pageAnalysis: PageAnalysis): SEOAnalysis {
  const issues: SEOIssue[] = [];
  const recommendations: SEORecommendation[] = [];

  // Title analysis
  if (!pageAnalysis.title) {
    issues.push({
      type: 'error',
      category: 'meta',
      message: 'Missing page title',
    });
  } else {
    if (pageAnalysis.performance.titleLength > 60) {
      issues.push({
        type: 'warning',
        category: 'meta',
        message: `Title too long (${pageAnalysis.performance.titleLength} characters, should be ≤60)`,
      });
    } else if (pageAnalysis.performance.titleLength < 30) {
      recommendations.push({
        priority: 'medium',
        category: 'meta',
        message: 'Consider lengthening title for better SEO impact',
        action: 'Expand title to 30-60 characters',
      });
    }
  }

  // Description analysis
  if (!pageAnalysis.description) {
    issues.push({
      type: 'error',
      category: 'meta',
      message: 'Missing meta description',
    });
  } else {
    if (pageAnalysis.performance.descriptionLength > 160) {
      issues.push({
        type: 'warning',
        category: 'meta',
        message: `Description too long (${pageAnalysis.performance.descriptionLength} characters, should be ≤160)`,
      });
    } else if (pageAnalysis.performance.descriptionLength < 120) {
      recommendations.push({
        priority: 'medium',
        category: 'meta',
        message: 'Consider lengthening description for better CTR',
        action: 'Expand description to 120-160 characters',
      });
    }
  }

  // Canonical URL
  if (!pageAnalysis.canonical) {
    recommendations.push({
      priority: 'high',
      category: 'structure',
      message: 'Missing canonical URL',
      action: 'Add canonical link tag',
    });
  }

  // Open Graph
  if (!pageAnalysis.openGraph.title) {
    recommendations.push({
      priority: 'high',
      category: 'meta',
      message: 'Missing Open Graph title',
      action: 'Add og:title meta property',
    });
  }

  if (!pageAnalysis.openGraph.description) {
    recommendations.push({
      priority: 'high',
      category: 'meta',
      message: 'Missing Open Graph description',
      action: 'Add og:description meta property',
    });
  }

  if (!pageAnalysis.openGraph.image) {
    recommendations.push({
      priority: 'high',
      category: 'meta',
      message: 'Missing Open Graph image',
      action: 'Add og:image meta property with 1200x630 image',
    });
  }

  // H1 tags
  if (pageAnalysis.performance.h1Count === 0) {
    issues.push({
      type: 'error',
      category: 'structure',
      message: 'Missing H1 tag',
    });
  } else if (pageAnalysis.performance.h1Count > 1) {
    issues.push({
      type: 'warning',
      category: 'structure',
      message: `Multiple H1 tags found (${pageAnalysis.performance.h1Count})`,
    });
  }

  // Structured data
  if (pageAnalysis.structuredData.length === 0) {
    recommendations.push({
      priority: 'medium',
      category: 'structure',
      message: 'No structured data found',
      action: 'Add JSON-LD structured data for better rich snippets',
    });
  }

  // Calculate score
  let score = 100;
  issues.forEach(issue => {
    score -= issue.type === 'error' ? 20 : 10;
  });
  recommendations.forEach(rec => {
    score -= rec.priority === 'high' ? 10 : rec.priority === 'medium' ? 5 : 2;
  });

  return {
    score: Math.max(0, score),
    issues,
    recommendations,
  };
}

async function outputJSON(analysis: SEOAnalysis, outputPath?: string) {
  const json = JSON.stringify(analysis, null, 2);
  
  if (outputPath) {
    await fs.writeFile(outputPath, json);
    console.log(chalk.green(`📄 Report saved to: ${outputPath}`));
  } else {
    console.log(json);
  }
}

async function outputHTML(analysis: SEOAnalysis, pageAnalysis: PageAnalysis, outputPath?: string) {
  const html = generateHTMLReport(analysis, pageAnalysis);
  const filename = outputPath || 'seo-report.html';
  
  await fs.writeFile(filename, html);
  console.log(chalk.green(`📄 HTML report saved to: ${filename}`));
}

function outputConsole(analysis: SEOAnalysis, pageAnalysis: PageAnalysis) {
  console.log('\n' + chalk.bold.blue('📊 SEO Analysis Report'));
  console.log('═'.repeat(50));
  
  // Score
  const scoreColor = analysis.score >= 90 ? 'green' : analysis.score >= 70 ? 'yellow' : 'red';
  console.log(chalk.bold(`🎯 Overall Score: ${chalk[scoreColor](analysis.score)}/100`));
  
  // Issues
  if (analysis.issues.length > 0) {
    console.log('\n' + chalk.bold.red('❌ Issues:'));
    analysis.issues.forEach(issue => {
      const icon = issue.type === 'error' ? '🔴' : '🟡';
      console.log(`  ${icon} ${chalk.bold(issue.type.toUpperCase())}: ${issue.message}`);
    });
  }
  
  // Recommendations
  if (analysis.recommendations.length > 0) {
    console.log('\n' + chalk.bold.yellow('💡 Recommendations:'));
    analysis.recommendations.forEach(rec => {
      const icon = rec.priority === 'high' ? '🔥' : rec.priority === 'medium' ? '⚡' : '💡';
      console.log(`  ${icon} ${chalk.bold(rec.priority.toUpperCase())}: ${rec.message}`);
      console.log(`     ${chalk.gray('→')} ${rec.action}`);
    });
  }
  
  // Page details
  console.log('\n' + chalk.bold.blue('📄 Page Details:'));
  console.log(`  Title: ${pageAnalysis.title || chalk.red('Missing')}`);
  console.log(`  Description: ${pageAnalysis.description || chalk.red('Missing')}`);
  console.log(`  Canonical: ${pageAnalysis.canonical || chalk.yellow('Missing')}`);
  console.log(`  H1 tags: ${pageAnalysis.performance.h1Count}`);
  console.log(`  Images: ${pageAnalysis.performance.imageCount}`);
  console.log(`  Structured data items: ${pageAnalysis.structuredData.length}`);
  
  if (analysis.score === 100) {
    console.log('\n' + chalk.green.bold('🎉 Perfect SEO score! Great job!'));
  } else if (analysis.score >= 90) {
    console.log('\n' + chalk.green('✅ Excellent SEO! Just a few minor improvements possible.'));
  } else if (analysis.score >= 70) {
    console.log('\n' + chalk.yellow('⚠️ Good SEO, but there\'s room for improvement.'));
  } else {
    console.log('\n' + chalk.red('🚨 SEO needs significant improvement.'));
  }
}

function generateHTMLReport(analysis: SEOAnalysis, pageAnalysis: PageAnalysis): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SEO Analysis Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; margin: 40px; line-height: 1.6; }
    .header { text-align: center; margin-bottom: 40px; }
    .score { font-size: 48px; font-weight: bold; margin: 20px 0; }
    .score.excellent { color: #22c55e; }
    .score.good { color: #eab308; }
    .score.poor { color: #ef4444; }
    .section { margin: 30px 0; }
    .issue, .recommendation { padding: 15px; margin: 10px 0; border-radius: 8px; }
    .error { background: #fee2e2; border-left: 4px solid #ef4444; }
    .warning { background: #fef3c7; border-left: 4px solid #eab308; }
    .high { background: #fef2f2; border-left: 4px solid #ef4444; }
    .medium { background: #fef3c7; border-left: 4px solid #eab308; }
    .low { background: #f0f9ff; border-left: 4px solid #3b82f6; }
    .details { background: #f8fafc; padding: 20px; border-radius: 8px; }
    .details table { width: 100%; border-collapse: collapse; }
    .details td { padding: 8px; border-bottom: 1px solid #e2e8f0; }
    .details td:first-child { font-weight: bold; width: 150px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>SEO Analysis Report</h1>
    <p>Generated on ${new Date().toLocaleString()}</p>
    <div class="score ${analysis.score >= 90 ? 'excellent' : analysis.score >= 70 ? 'good' : 'poor'}">
      ${analysis.score}/100
    </div>
  </div>

  ${analysis.issues.length > 0 ? `
  <div class="section">
    <h2>❌ Issues</h2>
    ${analysis.issues.map(issue => `
      <div class="issue ${issue.type}">
        <strong>${issue.type.toUpperCase()}</strong>: ${issue.message}
      </div>
    `).join('')}
  </div>
  ` : ''}

  ${analysis.recommendations.length > 0 ? `
  <div class="section">
    <h2>💡 Recommendations</h2>
    ${analysis.recommendations.map(rec => `
      <div class="recommendation ${rec.priority}">
        <strong>${rec.priority.toUpperCase()} PRIORITY</strong>: ${rec.message}
        <br><em>Action: ${rec.action}</em>
      </div>
    `).join('')}
  </div>
  ` : ''}

  <div class="section">
    <h2>📄 Page Details</h2>
    <div class="details">
      <table>
        <tr><td>URL</td><td>${pageAnalysis.url}</td></tr>
        <tr><td>Title</td><td>${pageAnalysis.title || '<em>Missing</em>'}</td></tr>
        <tr><td>Description</td><td>${pageAnalysis.description || '<em>Missing</em>'}</td></tr>
        <tr><td>Canonical</td><td>${pageAnalysis.canonical || '<em>Missing</em>'}</td></tr>
        <tr><td>H1 Count</td><td>${pageAnalysis.performance.h1Count}</td></tr>
        <tr><td>Images</td><td>${pageAnalysis.performance.imageCount}</td></tr>
        <tr><td>Internal Links</td><td>${pageAnalysis.performance.internalLinks}</td></tr>
        <tr><td>External Links</td><td>${pageAnalysis.performance.externalLinks}</td></tr>
        <tr><td>Structured Data</td><td>${pageAnalysis.structuredData.length} items</td></tr>
      </table>
    </div>
  </div>
</body>
</html>
  `.trim();
}