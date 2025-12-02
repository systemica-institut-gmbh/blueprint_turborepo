// src/static/manifest.ts

import type { ManifestConfig, ManifestIcon } from '../types';
import { EnvironmentManager } from '../core/environment';

export interface WebAppManifest {
  name: string;
  short_name?: string;
  description?: string;
  start_url?: string;
  display?: 'fullscreen' | 'standalone' | 'minimal-ui' | 'browser';
  orientation?: 'portrait' | 'landscape' | 'any';
  theme_color?: string;
  background_color?: string;
  scope?: string;
  categories?: string[];
  screenshots?: ManifestScreenshot[];
  icons?: ManifestIcon[];
  shortcuts?: ManifestShortcut[];
  related_applications?: RelatedApplication[];
  prefer_related_applications?: boolean;
  lang?: string;
  dir?: 'ltr' | 'rtl' | 'auto';
}

export interface ManifestScreenshot {
  src: string;
  sizes: string;
  type: string;
  platform?: 'wide' | 'narrow';
  label?: string;
}

export interface ManifestShortcut {
  name: string;
  short_name?: string;
  description?: string;
  url: string;
  icons?: ManifestIcon[];
}

export interface RelatedApplication {
  platform: string;
  url?: string;
  id?: string;
}

export class ManifestGenerator {
  private static instance: ManifestGenerator;
  private environmentManager: EnvironmentManager;

  private constructor() {
    this.environmentManager = EnvironmentManager.getInstance();
  }

  public static getInstance(): ManifestGenerator {
    if (!ManifestGenerator.instance) {
      ManifestGenerator.instance = new ManifestGenerator();
    }
    return ManifestGenerator.instance;
  }

  public generateManifest(config: ManifestConfig): WebAppManifest {
    const env = this.environmentManager.getEnvironment();
    const baseUrl = env.baseUrl;

    const manifest: WebAppManifest = {
      name: config.name,
      short_name: config.shortName,
      description: config.description,
      start_url: config.startUrl || '/',
      display: config.display || 'standalone',
      theme_color: config.themeColor || '#000000',
      background_color: config.backgroundColor || '#ffffff',
      scope: '/',
      lang: 'en',
      dir: 'ltr',
      icons: this.processIcons(config.icons || [], baseUrl),
    };

    return manifest;
  }

  public generatePWAManifest(config: ManifestConfig & {
    categories?: string[];
    screenshots?: ManifestScreenshot[];
    shortcuts?: ManifestShortcut[];
    orientation?: 'portrait' | 'landscape' | 'any';
  }): WebAppManifest {
    const basicManifest = this.generateManifest(config);
    const env = this.environmentManager.getEnvironment();
    const baseUrl = env.baseUrl;

    return {
      ...basicManifest,
      categories: config.categories,
      orientation: config.orientation || 'portrait',
      screenshots: config.screenshots ? this.processScreenshots(config.screenshots, baseUrl) : undefined,
      shortcuts: config.shortcuts ? this.processShortcuts(config.shortcuts, baseUrl) : undefined,
    };
  }

  public generateEcommerceManifest(config: ManifestConfig & {
    businessHours?: string;
    paymentMethods?: string[];
    currency?: string;
  }): WebAppManifest {
    const basicManifest = this.generateManifest(config);

    return {
      ...basicManifest,
      categories: ['shopping', 'business'],
      shortcuts: [
        {
          name: 'Shop',
          url: '/shop',
          description: 'Browse our products',
        },
        {
          name: 'Cart',
          url: '/cart',
          description: 'View shopping cart',
        },
        {
          name: 'Account',
          url: '/account',
          description: 'Manage your account',
        },
        {
          name: 'Orders',
          url: '/orders',
          description: 'Track your orders',
        },
      ],
    };
  }

  public generateBlogManifest(config: ManifestConfig): WebAppManifest {
    const basicManifest = this.generateManifest(config);

    return {
      ...basicManifest,
      categories: ['news', 'education'],
      shortcuts: [
        {
          name: 'Latest Posts',
          url: '/blog',
          description: 'Read the latest articles',
        },
        {
          name: 'Categories',
          url: '/categories',
          description: 'Browse by category',
        },
        {
          name: 'Archive',
          url: '/archive',
          description: 'Browse past articles',
        },
        {
          name: 'About',
          url: '/about',
          description: 'Learn more about us',
        },
      ],
    };
  }

  public addMobileAppIntegration(manifest: WebAppManifest, apps: RelatedApplication[]): WebAppManifest {
    return {
      ...manifest,
      related_applications: apps,
      prefer_related_applications: false, // Keep web app as primary
    };
  }

  public optimizeForInstallation(manifest: WebAppManifest): WebAppManifest {
    // Ensure we have all required icons for installation
    const requiredSizes = ['72x72', '96x96', '128x128', '144x144', '152x152', '192x192', '384x384', '512x512'];
    const existingSizes = manifest.icons?.map(icon => icon.sizes) || [];
    const missingSizes = requiredSizes.filter(size => !existingSizes.includes(size));

    if (missingSizes.length > 0) {
      console.warn(`Missing icon sizes for optimal installation: ${missingSizes.join(', ')}`);
    }

    return {
      ...manifest,
      display: 'standalone', // Optimal for installation
      start_url: '/?source=pwa', // Track PWA launches
      scope: '/',
    };
  }

  public validateManifest(manifest: WebAppManifest): { valid: boolean; errors: string[]; warnings: string[] } {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Required fields
    if (!manifest.name) {
      errors.push('Name is required');
    }

    if (!manifest.icons || manifest.icons.length === 0) {
      errors.push('At least one icon is required');
    } else {
      // Check for essential icon sizes
      const iconSizes = manifest.icons.map(icon => icon.sizes);
      if (!iconSizes.includes('192x192')) {
        warnings.push('Missing 192x192 icon for home screen installation');
      }
      if (!iconSizes.includes('512x512')) {
        warnings.push('Missing 512x512 icon for splash screen');
      }

      // Validate icon properties
      manifest.icons.forEach((icon, index) => {
        if (!icon.src) {
          errors.push(`Icon ${index}: src is required`);
        }
        if (!icon.sizes) {
          errors.push(`Icon ${index}: sizes is required`);
        }
        if (!icon.type) {
          warnings.push(`Icon ${index}: type should be specified`);
        }
      });
    }

    // Validate colors
    if (manifest.theme_color && !this.isValidColor(manifest.theme_color)) {
      errors.push(`Invalid theme_color: ${manifest.theme_color}`);
    }

    if (manifest.background_color && !this.isValidColor(manifest.background_color)) {
      errors.push(`Invalid background_color: ${manifest.background_color}`);
    }

    // Validate start_url
    if (manifest.start_url && !manifest.start_url.startsWith('/') && !manifest.start_url.startsWith('http')) {
      warnings.push('start_url should be relative to origin or absolute URL');
    }

    // Check for PWA optimization
    if (manifest.display === 'browser') {
      warnings.push('Consider using "standalone" or "minimal-ui" display for better app experience');
    }

    if (!manifest.short_name && manifest.name.length > 12) {
      warnings.push('Consider adding short_name for better home screen display');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  public serializeManifest(manifest: WebAppManifest): string {
    // Clean up undefined values
    const cleanManifest = JSON.parse(JSON.stringify(manifest));
    return JSON.stringify(cleanManifest, null, 2);
  }

  private processIcons(icons: ManifestIcon[], baseUrl: string): ManifestIcon[] {
    return icons.map(icon => ({
      ...icon,
      src: this.resolveUrl(icon.src, baseUrl),
    }));
  }

  private processScreenshots(screenshots: ManifestScreenshot[], baseUrl: string): ManifestScreenshot[] {
    return screenshots.map(screenshot => ({
      ...screenshot,
      src: this.resolveUrl(screenshot.src, baseUrl),
    }));
  }

  private processShortcuts(shortcuts: ManifestShortcut[], baseUrl: string): ManifestShortcut[] {
    return shortcuts.map(shortcut => ({
      ...shortcut,
      url: this.resolveUrl(shortcut.url, baseUrl),
      icons: shortcut.icons ? this.processIcons(shortcut.icons, baseUrl) : undefined,
    }));
  }

  private resolveUrl(url: string, baseUrl: string): string {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return url.startsWith('/') ? `${baseUrl}${url}` : `${baseUrl}/${url}`;
  }

  private isValidColor(color: string): boolean {
    // Basic color validation - hex colors
    if (/^#([0-9A-F]{3}){1,2}$/i.test(color)) {
      return true;
    }
    
    // Named colors (basic check)
    const namedColors = ['black', 'white', 'red', 'green', 'blue', 'yellow', 'orange', 'purple', 'pink', 'gray', 'grey'];
    if (namedColors.includes(color.toLowerCase())) {
      return true;
    }
    
    // RGB/RGBA colors
    if (/^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(,\s*[\d.]+)?\s*\)$/i.test(color)) {
      return true;
    }
    
    return false;
  }
}