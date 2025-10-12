import { App, Plugin, ref, computed, onMounted, onUnmounted } from 'vue';
import { SEOConfig, GeneratedSEO } from '../types';
import { MetaManager } from '../core/meta-manager';
import { StructuredDataManager } from '../core/structured-data';

// Export the structured data types that are being used
export type {
  ArticleData,
  BreadcrumbItem,
  OrganizationData,
} from '../core/structured-data';

// Vue 3 Composition API for SEO
export function useSEO(config: SEOConfig) {
  const metaManager = MetaManager.getInstance();
  const generatedSEO = ref<GeneratedSEO | null>(null);

  const updateSEO = (newConfig: SEOConfig) => {
    const path = typeof window !== 'undefined' ? window.location.pathname : '/';
    generatedSEO.value = metaManager.generateSEO(newConfig, path);
    
    if (typeof document !== 'undefined') {
      updateDocumentHead(generatedSEO.value);
    }
  };

  onMounted(() => {
    updateSEO(config);
  });

  return {
    seo: computed(() => generatedSEO.value),
    seoData: computed(() => generatedSEO.value), // Add this for compatibility
    updateSEO,
  };
}

export function useStructuredData() {
  const structuredDataManager = StructuredDataManager.getInstance();

  return {
    organization: structuredDataManager.createOrganization.bind(structuredDataManager),
    article: structuredDataManager.createArticle.bind(structuredDataManager),
    breadcrumbList: structuredDataManager.createBreadcrumbList.bind(structuredDataManager),
    website: structuredDataManager.createWebsite.bind(structuredDataManager),
    localBusiness: structuredDataManager.createLocalBusiness.bind(structuredDataManager),
    product: structuredDataManager.createProduct.bind(structuredDataManager),
    faqPage: structuredDataManager.createFAQPage.bind(structuredDataManager),
    validate: structuredDataManager.validateStructuredData.bind(structuredDataManager),
    serialize: structuredDataManager.serializeStructuredData.bind(structuredDataManager),
  };
}

// Vue 3 Plugin
export const SEOPlugin: Plugin = {
  install(app: App, options: { defaultConfig?: SEOConfig } = {}) {
    const metaManager = MetaManager.getInstance();

    // Global properties
    app.config.globalProperties.$seo = {
      generate: (config: SEOConfig, path?: string) => metaManager.generateSEO(config, path),
      update: (config: SEOConfig) => {
        const path = typeof window !== 'undefined' ? window.location.pathname : '/';
        const seo = metaManager.generateSEO(config, path);
        if (typeof document !== 'undefined') {
          updateDocumentHead(seo);
        }
        return seo;
      },
      seoData: null as GeneratedSEO | null, // Add seoData property
    };

    // Provide default config
    if (options.defaultConfig) {
      app.provide('seo-config', options.defaultConfig);
    }
  },
};

// Vue 2 Mixin (for backward compatibility)
export const SEOMixin = {
  data() {
    return {
      seoData: null as GeneratedSEO | null,
    };
  },
  methods: {
    updateSEO(this: { seoData: GeneratedSEO | null }, config: SEOConfig) {
      const metaManager = MetaManager.getInstance();
      const path = typeof window !== 'undefined' ? window.location.pathname : '/';
      this.seoData = metaManager.generateSEO(config, path);
      
      if (typeof document !== 'undefined' && this.seoData) {
        updateDocumentHead(this.seoData);
      }
    },
  },
};


// Nuxt.js integration helpers
export function createNuxtSEOConfig(config: SEOConfig) {
  const metaManager = MetaManager.getInstance();
  const seo = metaManager.generateSEO(config);

  return {
    title: seo.title,
    meta: seo.metaTags.map(tag => ({
      ...(tag.name && { name: tag.name }),
      ...(tag.property && { property: tag.property }),
      ...(tag.httpEquiv && { 'http-equiv': tag.httpEquiv }),
      content: tag.content,
    })),
    link: seo.linkTags.map(tag => ({
      rel: tag.rel,
      ...(tag.href && { href: tag.href }),
      ...(tag.type && { type: tag.type }),
      ...(tag.sizes && { sizes: tag.sizes }),
      ...(tag.color && { color: tag.color }),
      ...(tag.as && { as: tag.as }),
      ...(tag.crossorigin && { crossorigin: tag.crossorigin }),
    })),
    script: seo.structuredData.map(data => ({
      type: 'application/ld+json',
      innerHTML: JSON.stringify(data, null, 0),
    })),
  };
}

// Helper function to update document head (same as React version)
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

export default SEOPlugin;