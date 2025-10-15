#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { generateSitemapCommand } from './generate-sitemap';
import { analyzeCommand } from './analyze';
import { buildOptimizeCommand } from './build-optimize';

const program = new Command();

program
  .name('seo')
  .description('Advanced SEO toolkit for modern web applications')
  .version('1.0.0');

program
  .command('generate-sitemap')
  .description('Generate XML sitemap for your site')
  .option('-c, --config <path>', 'Path to configuration file', 'seo.config.js')
  .option('-o, --output <path>', 'Output directory', 'public')
  .option('-u, --url <url>', 'Base URL for the sitemap')
  .option('--dry-run', 'Show what would be generated without writing files')
  .action(generateSitemapCommand);

program
  .command('analyze')
  .description('Analyze your site for SEO issues')
  .option('-u, --url <url>', 'URL to analyze')
  .option('-c, --config <path>', 'Path to configuration file', 'seo.config.js')
  .option('-o, --output <path>', 'Output file for the report')
  .option('--format <format>', 'Report format (json, html, console)', 'console')
  .action(analyzeCommand);

program
  .command('build-optimize')
  .description('Optimize build output for SEO')
  .option('-d, --dir <path>', 'Build directory', '.next')
  .option('-c, --config <path>', 'Path to configuration file', 'seo.config.js')
  .option('--analyze-bundle', 'Analyze bundle for SEO impact')
  .action(buildOptimizeCommand);

// Global error handler
program.exitOverride((err) => {
  if (err.code === 'commander.help') {
    process.exit(0);
  }
  if (err.code === 'commander.version') {
    process.exit(0);
  }
  
  console.error(chalk.red('✗'), chalk.red('Error:'), err.message);
  process.exit(1);
});

// Parse command line arguments
program.parse();

// Show help if no command provided
if (process.argv.length <= 2) {
  program.help();
}