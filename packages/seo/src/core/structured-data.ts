import type { StructuredDataItem } from '../types';
import { STRUCTURED_DATA_TEMPLATES } from '../config/defaults';
import { EnvironmentManager } from './environment';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface ArticleData {
  headline: string;
  description?: string;
  image?: string[];
  datePublished: string;
  dateModified?: string;
  author: {
    name: string;
    url?: string;
  };
  publisher: {
    name: string;
    logo: string;
  };
  mainEntityOfPage?: string;
}

export interface OrganizationData {
  name: string;
  url: string;
  logo: string;
  description?: string;
  sameAs?: string[];
  contactPoint?: {
    telephone?: string;
    contactType?: string;
    email?: string;
  };
  address?: {
    streetAddress?: string;
    addressLocality?: string;
    addressRegion?: string;
    postalCode?: string;
    addressCountry?: string;
  };
}

export class StructuredDataManager {
  private static instance: StructuredDataManager;
  private environmentManager: EnvironmentManager;

  private constructor() {
    this.environmentManager = EnvironmentManager.getInstance();
  }

  public static getInstance(): StructuredDataManager {
    if (!StructuredDataManager.instance) {
      StructuredDataManager.instance = new StructuredDataManager();
    }
    return StructuredDataManager.instance;
  }

  public createOrganization(data: OrganizationData): StructuredDataItem {
    const baseUrl = this.environmentManager.getBaseUrl();
    
    return {
      ...STRUCTURED_DATA_TEMPLATES.ORGANIZATION,
      name: data.name,
      url: data.url || baseUrl,
      logo: {
        '@type': 'ImageObject',
        url: this.resolveUrl(data.logo),
      },
      description: data.description,
      sameAs: data.sameAs || [],
      contactPoint: data.contactPoint ? {
        '@type': 'ContactPoint',
        ...data.contactPoint,
      } : undefined,
      address: data.address ? {
        '@type': 'PostalAddress',
        ...data.address,
      } : undefined,
    };
  }

  public createArticle(data: ArticleData): StructuredDataItem {
    const baseUrl = this.environmentManager.getBaseUrl();
    
    return {
      ...STRUCTURED_DATA_TEMPLATES.ARTICLE,
      headline: data.headline,
      description: data.description,
      image: data.image || [],
      datePublished: data.datePublished,
      dateModified: data.dateModified || data.datePublished,
      mainEntityOfPage: data.mainEntityOfPage || `${baseUrl}/`,
      author: {
        '@type': 'Person',
        name: data.author.name,
        url: data.author.url,
      },
      publisher: {
        '@type': 'Organization',
        name: data.publisher.name,
        logo: {
          '@type': 'ImageObject',
          url: this.resolveUrl(data.publisher.logo),
        },
      },
    };
  }

  public createBreadcrumbList(items: BreadcrumbItem[]): StructuredDataItem {
    return {
      ...STRUCTURED_DATA_TEMPLATES.BREADCRUMB_LIST,
      itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: this.resolveUrl(item.url),
      })),
    };
  }

  public createWebsite(data: { name: string; url?: string; description?: string; potentialAction?: any }): StructuredDataItem {
    const baseUrl = this.environmentManager.getBaseUrl();
    
    return {
      ...STRUCTURED_DATA_TEMPLATES.WEBSITE,
      name: data.name,
      url: data.url || baseUrl,
      description: data.description,
      potentialAction: data.potentialAction || {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${baseUrl}/search?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    };
  }

  public createLocalBusiness(data: {
    name: string;
    description?: string;
    address: {
      streetAddress: string;
      addressLocality: string;
      addressRegion: string;
      postalCode: string;
      addressCountry: string;
    };
    telephone?: string;
    openingHours?: string[];
    geo?: {
      latitude: number;
      longitude: number;
    };
    priceRange?: string;
  }): StructuredDataItem {
    const baseUrl = this.environmentManager.getBaseUrl();
    
    return {
      ...STRUCTURED_DATA_TEMPLATES.LOCAL_BUSINESS,
      name: data.name,
      description: data.description,
      address: {
        '@type': 'PostalAddress',
        ...data.address,
      },
      telephone: data.telephone,
      url: baseUrl,
      openingHours: data.openingHours,
      geo: data.geo ? {
        '@type': 'GeoCoordinates',
        latitude: data.geo.latitude,
        longitude: data.geo.longitude,
      } : undefined,
      priceRange: data.priceRange,
    };
  }

  public createProduct(data: {
    name: string;
    description?: string;
    image?: string[];
    brand?: string;
    sku?: string;
    offers: {
      price: string;
      priceCurrency: string;
      availability?: string;
      url?: string;
    };
    aggregateRating?: {
      ratingValue: number;
      reviewCount: number;
    };
  }): StructuredDataItem {
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: data.name,
      description: data.description,
      image: data.image || [],
      brand: data.brand ? {
        '@type': 'Brand',
        name: data.brand,
      } : undefined,
      sku: data.sku,
      offers: {
        '@type': 'Offer',
        price: data.offers.price,
        priceCurrency: data.offers.priceCurrency,
        availability: data.offers.availability || 'https://schema.org/InStock',
        url: data.offers.url,
      },
      aggregateRating: data.aggregateRating ? {
        '@type': 'AggregateRating',
        ratingValue: data.aggregateRating.ratingValue,
        reviewCount: data.aggregateRating.reviewCount,
      } : undefined,
    };
  }

  public createFAQPage(faqs: { question: string; answer: string }[]): StructuredDataItem {
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map(faq => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    };
  }

  public validateStructuredData(data: StructuredDataItem): boolean {
    try {
      // Basic validation
      if (!data['@context'] || !data['@type']) {
        return false;
      }

      // Ensure required fields are present based on type
      switch (data['@type']) {
        case 'Article':
          return !!(data.headline && data.datePublished && data.author);
        case 'Organization':
          return !!(data.name && data.url);
        case 'BreadcrumbList':
          return !!(data.itemListElement && Array.isArray(data.itemListElement));
        case 'Product':
          return !!(data.name && data.offers);
        default:
          return true;
      }
    } catch (error) {
      return false;
    }
  }

  public serializeStructuredData(data: StructuredDataItem[]): string {
    const validData = data.filter(item => this.validateStructuredData(item));
    
    if (validData.length === 0) {
      return '';
    }

    if (validData.length === 1) {
      return JSON.stringify(validData[0], null, 0);
    }

    return JSON.stringify(validData, null, 0);
  }

  private resolveUrl(url: string): string {
    // If it's already a full URL, return as-is
    if (url.startsWith('http://') || url.startsWith('https://')) {
        return url;
    }

    // Get base URL from environment manager
    const baseUrl = this.environmentManager.getBaseUrl();
    
    // Handle absolute paths correctly
    return url.startsWith('/') ? `${baseUrl}${url}` : `${baseUrl}/${url}`;
  }
}