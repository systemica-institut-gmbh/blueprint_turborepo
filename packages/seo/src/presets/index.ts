import type { SEOConfig } from '../types';
import { EnvironmentManager } from '../core/environment';

export interface PresetOptions {
  siteName: string;
  description: string;
  url?: string;
  logo?: string;
  social?: {
    twitter?: string;
    facebook?: string;
    instagram?: string;
    linkedin?: string;
  };
  contact?: {
    email?: string;
    phone?: string;
    address?: {
      street: string;
      city: string;
      state: string;
      zip: string;
      country: string;
    };
  };
}

export function createBlogPreset(options: PresetOptions): SEOConfig {
  const environmentManager = EnvironmentManager.getInstance();
  const baseUrl = options.url || environmentManager.getBaseUrl();

  return {
    titleTemplate: `%s | ${options.siteName}`,
    description: options.description,
    canonical: {
      strategy: 'environment-aware',
      baseUrl,
      trailingSlash: false,
    },
    openGraph: {
      type: 'website',
      siteName: options.siteName,
      url: baseUrl,
      locale: 'en_US',
      images: options.logo ? [
        {
          url: options.logo,
          width: 1200,
          height: 630,
          alt: options.siteName,
        }
      ] : [],
    },
    twitter: {
      card: 'summary_large_image',
      site: options.social?.twitter,
    },
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: options.siteName,
        url: baseUrl,
        description: options.description,
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${baseUrl}/search?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: options.siteName,
        url: baseUrl,
        logo: options.logo ? {
          '@type': 'ImageObject',
          url: options.logo,
        } : undefined,
        sameAs: Object.values(options.social || {}).filter(Boolean),
      },
    ].filter(Boolean),
    favicon: {
      ico: '/favicon.ico',
      svg: '/favicon.svg',
      appleTouchIcon: '/apple-touch-icon.png',
      safariPinnedTab: '/safari-pinned-tab.svg',
      themeColor: '#000000',
    },
    performance: {
      lazyImages: true,
      criticalCss: true,
      preload: ['/fonts/main.woff2'],
      dns: ['fonts.googleapis.com', 'fonts.gstatic.com'],
    },
  };
}

export function createEcommercePreset(options: PresetOptions & {
  currency?: string;
  paymentMethods?: string[];
  businessHours?: string[];
}): SEOConfig {
  const environmentManager = EnvironmentManager.getInstance();
  const baseUrl = options.url || environmentManager.getBaseUrl();

  return {
    titleTemplate: `%s | ${options.siteName}`,
    description: options.description,
    canonical: {
      strategy: 'environment-aware',
      baseUrl,
      trailingSlash: false,
    },
    openGraph: {
      type: 'website',
      siteName: options.siteName,
      url: baseUrl,
      locale: 'en_US',
      images: options.logo ? [
        {
          url: options.logo,
          width: 1200,
          height: 630,
          alt: options.siteName,
        }
      ] : [],
    },
    twitter: {
      card: 'summary_large_image',
      site: options.social?.twitter,
    },
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': `${baseUrl}/#organization`,
        name: options.siteName,
        url: baseUrl,
        logo: options.logo ? {
          '@type': 'ImageObject',
          url: options.logo,
        } : undefined,
        contactPoint: options.contact ? {
          '@type': 'ContactPoint',
          telephone: options.contact.phone,
          contactType: 'Customer Service',
          email: options.contact.email,
        } : undefined,
        address: options.contact?.address ? {
          '@type': 'PostalAddress',
          streetAddress: options.contact.address.street,
          addressLocality: options.contact.address.city,
          addressRegion: options.contact.address.state,
          postalCode: options.contact.address.zip,
          addressCountry: options.contact.address.country,
        } : undefined,
        sameAs: Object.values(options.social || {}).filter(Boolean),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        '@id': `${baseUrl}/#website`,
        url: baseUrl,
        name: options.siteName,
        description: options.description,
        publisher: {
          '@id': `${baseUrl}/#organization`,
        },
        potentialAction: [
          {
            '@type': 'SearchAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: `${baseUrl}/search?q={search_term_string}`,
            },
            'query-input': 'required name=search_term_string',
          },
        ],
      },
    ],
    favicon: {
      ico: '/favicon.ico',
      svg: '/favicon.svg',
      appleTouchIcon: '/apple-touch-icon.png',
      safariPinnedTab: '/safari-pinned-tab.svg',
      themeColor: '#000000',
    },
    performance: {
      lazyImages: true,
      criticalCss: true,
      preload: ['/fonts/main.woff2', '/images/hero.webp'],
      prefetch: ['/api/products', '/api/categories'],
      dns: ['cdn.shopify.com', 'fonts.googleapis.com'],
    },
  };
}

export function createLandingPagePreset(options: PresetOptions & {
  ctaText?: string;
  features?: string[];
  testimonials?: Array<{
    text: string;
    author: string;
    rating?: number;
  }>;
}): SEOConfig {
  const environmentManager = EnvironmentManager.getInstance();
  const baseUrl = options.url || environmentManager.getBaseUrl();

  return {
    title: options.siteName,
    description: options.description,
    canonical: {
      strategy: 'environment-aware',
      baseUrl,
      trailingSlash: false,
    },
    openGraph: {
      type: 'website',
      title: options.siteName,
      description: options.description,
      url: baseUrl,
      siteName: options.siteName,
      locale: 'en_US',
      images: options.logo ? [
        {
          url: options.logo,
          width: 1200,
          height: 630,
          alt: options.siteName,
        }
      ] : [],
    },
    twitter: {
      card: 'summary_large_image',
      site: options.social?.twitter,
      title: options.siteName,
      description: options.description,
    },
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: options.siteName,
        url: baseUrl,
        logo: options.logo ? {
          '@type': 'ImageObject',
          url: options.logo,
        } : undefined,
        sameAs: Object.values(options.social || {}).filter(Boolean),
      },
      // Add FAQ structured data if we have features
      ...(options.features ? [{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: options.features.map((feature, index) => ({
          '@type': 'Question',
          name: `What about ${feature}?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `Yes, we offer ${feature} as part of our service.`,
          },
        })),
      }] : []),
    ].filter(Boolean),
    favicon: {
      ico: '/favicon.ico',
      svg: '/favicon.svg',
      appleTouchIcon: '/apple-touch-icon.png',
      safariPinnedTab: '/safari-pinned-tab.svg',
      themeColor: '#000000',
    },
    performance: {
      lazyImages: false, // Landing pages often need fast first paint
      criticalCss: true,
      preload: ['/fonts/main.woff2', '/images/hero.webp'],
      dns: ['fonts.googleapis.com', 'www.google-analytics.com'],
    },
  };
}

export function createPortfolioPreset(options: PresetOptions & {
  profession: string;
  skills?: string[];
  projects?: Array<{
    name: string;
    description: string;
    url?: string;
  }>;
}): SEOConfig {
  const environmentManager = EnvironmentManager.getInstance();
  const baseUrl = options.url || environmentManager.getBaseUrl();

  return {
    titleTemplate: `%s | ${options.siteName} - ${options.profession}`,
    description: options.description,
    canonical: {
      strategy: 'environment-aware',
      baseUrl,
      trailingSlash: false,
    },
    openGraph: {
      type: 'profile',
      title: options.siteName,
      description: options.description,
      url: baseUrl,
      siteName: options.siteName,
      locale: 'en_US',
      images: options.logo ? [
        {
          url: options.logo,
          width: 1200,
          height: 630,
          alt: options.siteName,
        }
      ] : [],
    },
    twitter: {
      card: 'summary',
      site: options.social?.twitter,
      creator: options.social?.twitter,
    },
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: options.siteName,
        url: baseUrl,
        image: options.logo,
        jobTitle: options.profession,
        description: options.description,
        knowsAbout: options.skills || [],
        sameAs: Object.values(options.social || {}).filter(Boolean),
      },
      // Add portfolio works if available
      ...(options.projects ? options.projects.map(project => ({
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: project.name,
        description: project.description,
        url: project.url || `${baseUrl}/projects/${project.name.toLowerCase().replace(/\s+/g, '-')}`,
        creator: {
          '@type': 'Person',
          name: options.siteName,
        },
      })) : []),
    ].filter(Boolean),
    favicon: {
      ico: '/favicon.ico',
      svg: '/favicon.svg',
      appleTouchIcon: '/apple-touch-icon.png',
      safariPinnedTab: '/safari-pinned-tab.svg',
      themeColor: '#000000',
    },
    performance: {
      lazyImages: true,
      criticalCss: true,
      preload: ['/fonts/main.woff2'],
      dns: ['fonts.googleapis.com'],
    },
  };
}

// Export all presets
export const presets = {
  blog: createBlogPreset,
  ecommerce: createEcommercePreset,
  landingPage: createLandingPagePreset,
  portfolio: createPortfolioPreset,
};