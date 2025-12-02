import type { Environment } from '../types';

export class EnvironmentManager {
  private static instance: EnvironmentManager;
  private environment: Environment;

  private constructor() {
    this.environment = this.detectEnvironment();
  }

  public static getInstance(): EnvironmentManager {
    if (!EnvironmentManager.instance) {
      EnvironmentManager.instance = new EnvironmentManager();
    }
    return EnvironmentManager.instance;
  }

  public static resetInstance(): void {
    EnvironmentManager.instance = null as any;
  }

  public refreshEnvironment(): void {
    this.environment = this.detectEnvironment();
  }

  public getEnvironment(): Environment {
    return this.environment;
  }

  public isProduction(): boolean {
    return this.environment.isProduction;
  }

  public isDevelopment(): boolean {
    return this.environment.isDevelopment;
  }

  public isStaging(): boolean {
    return this.environment.isStaging;
  }

  public getBaseUrl(): string {
    return this.environment.baseUrl;
  }

  private detectEnvironment(): Environment {
    // Client-side detection: window exists AND process doesn't exist
    if (typeof window !== 'undefined' && typeof process === 'undefined') {
      const hostname = window.location.hostname;
      const protocol = window.location.protocol;
      const port = window.location.port;
      
      const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
      const hasStaging = hostname.includes('staging') || hostname.includes('preview');
      
      const isProduction = !isLocalhost && !hasStaging;
      const isStaging = hasStaging;
      const isDevelopment = isLocalhost;

      const baseUrl = `${protocol}//${hostname}${port ? `:${port}` : ''}`;

      return {
        isProduction,
        isStaging,
        isDevelopment,
        baseUrl,
      };
    }

    // Server-side environment detection
    const nodeEnv = process?.env?.NODE_ENV;
    const siteUrl = process?.env?.NEXT_PUBLIC_SITE_URL || process?.env?.SITE_URL;
    const vercelEnv = process?.env?.VERCEL_ENV;
    
    // Environment detection
    let isProduction = false;
    let isStaging = false;
    let isDevelopment = false;

    if (nodeEnv === 'production') {
      if (vercelEnv === 'preview') {
        isStaging = true;
      } else {
        isProduction = true;
      }
    } else {
      isDevelopment = true;
    }

    // Base URL - ALWAYS use siteUrl if provided, regardless of environment
    let baseUrl: string;
    if (siteUrl) {
      baseUrl = siteUrl;
    } else if (isDevelopment) {
      baseUrl = 'http://localhost:3000';
    } else {
      baseUrl = 'http://localhost';
    }

    return {
      isProduction,
      isStaging,
      isDevelopment,
      baseUrl: baseUrl.replace(/\/$/, ''),
    };
  }

  public updateEnvironment(overrides: Partial<Environment>): void {
    this.environment = {
      ...this.environment,
      ...overrides,
    };
  }

  public getRobotsDefault(): string {
    if (this.isProduction()) {
      return 'index,follow';
    }
    return 'noindex,nofollow';
  }

  public shouldIndexSite(): boolean {
    return this.isProduction();
  }

  public getCanonicalUrl(path: string = ''): string {
    const baseUrl = this.getBaseUrl();
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${baseUrl}${cleanPath}`;
  }
}