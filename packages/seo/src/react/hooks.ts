import { useState, useEffect, useContext, useMemo } from 'react';
import type { SEOConfig, GeneratedSEO, StructuredDataItem } from '../types';
import { MetaManager } from '../core/meta-manager';
import { StructuredDataManager } from '../core/structured-data';
import type { OrganizationData, ArticleData, BreadcrumbItem } from '../core/structured-data';
import { SEOContext } from './context';

interface UseSEOOptions {
  updateDocument?: boolean;
  mergeWithGlobal?: boolean;
}

export function useSEO(config: SEOConfig, options: UseSEOOptions = {}): GeneratedSEO {
  const { updateDocument = true, mergeWithGlobal = true } = options;
  const globalContext = useContext(SEOContext);
  const [generatedSEO, setGeneratedSEO] = useState<GeneratedSEO | null>(null);

  const finalConfig = useMemo(() => {
    if (mergeWithGlobal && globalContext?.config) {
      return {
        ...globalContext.config,
        ...config,
        openGraph: {
          ...globalContext.config.openGraph,
          ...config.openGraph,
        },
        twitter: {
          ...globalContext.config.twitter,
          ...config.twitter,
        },
      };
    }
    return config;
  }, [config, globalContext?.config, mergeWithGlobal]);

  useEffect(() => {
    const metaManager = MetaManager.getInstance();
    const path = typeof window !== 'undefined' ? window.location.pathname : '/';
    const seo = metaManager.generateSEO(finalConfig, path);
    setGeneratedSEO(seo);

    if (updateDocument && typeof document !== 'undefined') {
      updateDocumentHead(seo);
    }
  }, [finalConfig, updateDocument]);

  return generatedSEO || {
    title: '',
    metaTags: [],
    linkTags: [],
    structuredData: [],
    scripts: [],
  };
}

export function useStructuredData(): {
  organization: (data: OrganizationData) => StructuredDataItem;
  article: (data: ArticleData) => StructuredDataItem;
  breadcrumbList: (items: BreadcrumbItem[]) => StructuredDataItem;
  website: (data: any) => StructuredDataItem;
  localBusiness: (data: any) => StructuredDataItem;
  product: (data: any) => StructuredDataItem;
  faqPage: (data: any) => StructuredDataItem;
  validate: (data: StructuredDataItem) => boolean;
  serialize: (data: StructuredDataItem[]) => string;
} {
  const structuredDataManager = useMemo(() => StructuredDataManager.getInstance(), []);

  const addStructuredData = useMemo(() => ({
    organization: structuredDataManager.createOrganization.bind(structuredDataManager),
    article: structuredDataManager.createArticle.bind(structuredDataManager),
    breadcrumbList: structuredDataManager.createBreadcrumbList.bind(structuredDataManager),
    website: structuredDataManager.createWebsite.bind(structuredDataManager),
    localBusiness: structuredDataManager.createLocalBusiness.bind(structuredDataManager),
    product: structuredDataManager.createProduct.bind(structuredDataManager),
    faqPage: structuredDataManager.createFAQPage.bind(structuredDataManager),
  }), [structuredDataManager]);

  return {
    ...addStructuredData,
    validate: structuredDataManager.validateStructuredData.bind(structuredDataManager),
    serialize: structuredDataManager.serializeStructuredData.bind(structuredDataManager),
  };
}

export function usePageSEO(config: SEOConfig & { path?: string }) {
  const { path, ...seoConfig } = config;
  const currentPath = typeof window !== 'undefined' ? window.location.pathname : path || '/';
  
  return useSEO({
    ...seoConfig,
    canonical: typeof seoConfig.canonical === 'object' 
      ? seoConfig.canonical 
      : { strategy: 'environment-aware' as const },
  });
}

export function useDynamicSEO() {
  const [seoConfig, setSeoConfig] = useState<SEOConfig>({});
  const seo = useSEO(seoConfig);

  const updateSEO = (newConfig: Partial<SEOConfig>) => {
    setSeoConfig(current => ({ ...current, ...newConfig }));
  };

  const resetSEO = () => {
    setSeoConfig({});
  };

  return {
    seo,
    updateSEO,
    resetSEO,
  };
}

export function useOGImage(title: string, options: {
  description?: string;
  template?: string;
  width?: number;
  height?: number;
} = {}) {
  const { description, template = 'default', width = 1200, height = 630 } = options;

  const ogImageUrl = useMemo(() => {
    const baseUrl = typeof window !== 'undefined' 
      ? window.location.origin 
      : 'http://localhost:3000';
    
    const params = new URLSearchParams({
      title: title.slice(0, 100),
      template,
      width: width.toString(),
      height: height.toString(),
    });

    if (description) {
      params.set('description', description.slice(0, 160));
    }

    return `${baseUrl}/api/og?${params.toString()}`;
  }, [title, description, template, width, height]);

  return ogImageUrl;
}

export function useSEOAnalysis(config: SEOConfig) {
  const [analysis, setAnalysis] = useState<{
    score: number;
    issues: Array<{ type: 'error' | 'warning' | 'info'; message: string }>;
    recommendations: Array<{ priority: 'high' | 'medium' | 'low'; message: string }>;
  } | null>(null);

  useEffect(() => {
    const issues: Array<{ type: 'error' | 'warning' | 'info'; message: string }> = [];
    const recommendations: Array<{ priority: 'high' | 'medium' | 'low'; message: string }> = [];

    // Title analysis
    if (!config.title) {
      issues.push({ type: 'error', message: 'Missing page title' });
    } else if (config.title.length > 60) {
      issues.push({ type: 'warning', message: 'Title is too long (over 60 characters)' });
    } else if (config.title.length < 30) {
      recommendations.push({ priority: 'medium', message: 'Consider lengthening title for better SEO' });
    }

    // Description analysis
    if (!config.description) {
      issues.push({ type: 'error', message: 'Missing meta description' });
    } else if (config.description.length > 160) {
      issues.push({ type: 'warning', message: 'Meta description is too long (over 160 characters)' });
    } else if (config.description.length < 120) {
      recommendations.push({ priority: 'medium', message: 'Consider lengthening description for better CTR' });
    }

    // Open Graph analysis
    if (config.openGraph) {
      if (!config.openGraph.title) {
        recommendations.push({ priority: 'medium', message: 'Add Open Graph title for better social sharing' });
      }
      if (!config.openGraph.description) {
        recommendations.push({ priority: 'medium', message: 'Add Open Graph description for better social sharing' });
      }
      if (!config.openGraph.images || config.openGraph.images.length === 0) {
        recommendations.push({ priority: 'high', message: 'Add Open Graph image for better social sharing' });
      }
    } else {
      recommendations.push({ priority: 'high', message: 'Add Open Graph meta tags for social media sharing' });
    }

    // Calculate score
    const maxScore = 100;
    let score = maxScore;
    
    issues.forEach(issue => {
      score -= issue.type === 'error' ? 20 : 10;
    });

    recommendations.forEach(rec => {
      score -= rec.priority === 'high' ? 10 : rec.priority === 'medium' ? 5 : 2;
    });

    setAnalysis({
      score: Math.max(0, score),
      issues,
      recommendations,
    });
  }, [config]);

  return analysis;
}

// Helper function to update document head
function updateDocumentHead(seo: GeneratedSEO) {
  if (typeof document === 'undefined') return;

  // Update title
  if (seo.title) {
    document.title = seo.title;
  }

  // Remove existing SEO meta tags
  const existingMetaTags = document.querySelectorAll('meta[data-seo="true"]');
  existingMetaTags.forEach(tag => tag.remove());

  // Remove existing SEO link tags
  const existingLinkTags = document.querySelectorAll('link[data-seo="true"]');
  existingLinkTags.forEach(tag => tag.remove());

  // Add new meta tags
  seo.metaTags.forEach(tag => {
    const metaElement = document.createElement('meta');
    
    if (tag.name) metaElement.setAttribute('name', tag.name);
    if (tag.property) metaElement.setAttribute('property', tag.property);
    if (tag.httpEquiv) metaElement.setAttribute('http-equiv', tag.httpEquiv);
    
    metaElement.setAttribute('content', tag.content);
    metaElement.setAttribute('data-seo', 'true');
    
    document.head.appendChild(metaElement);
  });

  // Add new link tags
  seo.linkTags.forEach(tag => {
    const linkElement = document.createElement('link');
    
    linkElement.setAttribute('rel', tag.rel);
    if (tag.href) linkElement.setAttribute('href', tag.href);
    if (tag.type) linkElement.setAttribute('type', tag.type);
    if (tag.sizes) linkElement.setAttribute('sizes', tag.sizes);
    if (tag.color) linkElement.setAttribute('color', tag.color);
    if (tag.as) linkElement.setAttribute('as', tag.as);
    if (tag.crossorigin) linkElement.setAttribute('crossorigin', tag.crossorigin);
    
    linkElement.setAttribute('data-seo', 'true');
    
    document.head.appendChild(linkElement);
  });

  // Remove existing structured data scripts
  const existingScripts = document.querySelectorAll('script[data-seo-structured="true"]');
  existingScripts.forEach(script => script.remove());

  // Add structured data
  if (seo.structuredData.length > 0) {
    const structuredDataManager = StructuredDataManager.getInstance();
    const serialized = structuredDataManager.serializeStructuredData(seo.structuredData);
    
    if (serialized) {
      const scriptElement = document.createElement('script');
      scriptElement.type = 'application/ld+json';
      scriptElement.textContent = serialized;
      scriptElement.setAttribute('data-seo-structured', 'true');
      document.head.appendChild(scriptElement);
    }
  }
}