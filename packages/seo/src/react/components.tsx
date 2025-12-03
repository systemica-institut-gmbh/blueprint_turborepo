import React from 'react';
import type { ReactNode } from 'react';
import type { SEOConfig, StructuredDataItem } from '../types';
import { useSEO, useStructuredData } from './hooks';
import { StructuredDataManager } from '../core/structured-data';

interface SEOHeadProps {
  config: SEOConfig;
  children?: ReactNode;
}

export function SEOHead({ config, children }: SEOHeadProps) {
  const seo = useSEO(config, { updateDocument: false });

  return (
    <>
      {seo.title && <title>{seo.title}</title>}
      
      {seo.metaTags.map((tag, index) => (
        <meta
          key={`meta-${index}`}
          {...(tag.name && { name: tag.name })}
          {...(tag.property && { property: tag.property })}
          {...(tag.httpEquiv && { httpEquiv: tag.httpEquiv })}
          content={tag.content}
        />
      ))}

      {seo.linkTags.map((tag, index) => (
        <link
          key={`link-${index}`}
          rel={tag.rel}
          {...(tag.href && { href: tag.href })}
          {...(tag.type && { type: tag.type })}
          {...(tag.sizes && { sizes: tag.sizes })}
          {...(tag.color && { color: tag.color })}
          {...(tag.as && { as: tag.as })}
          {...(tag.crossorigin && { crossOrigin: tag.crossorigin as "anonymous" | "use-credentials" })}
        />
      ))}

      {seo.structuredData.length > 0 && (
        <StructuredDataScript data={seo.structuredData} />
      )}

      {children}
    </>
  );
}

interface StructuredDataScriptProps {
  data: StructuredDataItem | StructuredDataItem[];
}

export function StructuredDataScript({ data }: StructuredDataScriptProps) {
  const structuredDataManager = StructuredDataManager.getInstance();
  const dataArray = Array.isArray(data) ? data : [data];
  const serialized = structuredDataManager.serializeStructuredData(dataArray);

  if (!serialized) return null;

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serialized }}
    />
  );
}

interface BreadcrumbProps {
  items: Array<{ name: string; url: string }>;
  className?: string;
  separator?: ReactNode;
  generateStructuredData?: boolean;
}

export function Breadcrumb({ 
  items, 
  className = '', 
  separator = '/', 
  generateStructuredData = true 
}: BreadcrumbProps) {
  const { breadcrumbList } = useStructuredData();

  const structuredData = generateStructuredData 
    ? breadcrumbList(items)
    : null;

  return (
    <>
      {structuredData && <StructuredDataScript data={structuredData} />}
      
      <nav className={className} aria-label="Breadcrumb">
        <ol style={{ display: 'flex', listStyle: 'none', margin: 0, padding: 0 }}>
          {items.map((item, index) => (
            <li key={index} style={{ display: 'flex', alignItems: 'center' }}>
              {index > 0 && (
                <span style={{ margin: '0 8px' }} aria-hidden="true">
                  {separator}
                </span>
              )}
              {index === items.length - 1 ? (
                <span aria-current="page">{item.name}</span>
              ) : (
                <a href={item.url}>{item.name}</a>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}

interface ArticleWrapperProps {
  children: ReactNode;
  article: {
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
  };
}

export function ArticleWrapper({ children, article }: ArticleWrapperProps) {
  const { article: createArticle } = useStructuredData();
  const structuredData = createArticle(article);

  return (
    <>
      <StructuredDataScript data={structuredData} />
      <article>{children}</article>
    </>
  );
}

interface FAQSectionProps {
  faqs: Array<{ question: string; answer: string }>;
  children?: ReactNode;
  className?: string;
}

export function FAQSection({ faqs, children, className }: FAQSectionProps) {
  const { faqPage } = useStructuredData();
  const structuredData = faqPage(faqs);

  return (
    <>
      <StructuredDataScript data={structuredData} />
      <section className={className}>
        {children || (
          <div>
            {faqs.map((faq, index) => (
              <details key={index}>
                <summary>{faq.question}</summary>
                <div dangerouslySetInnerHTML={{ __html: faq.answer }} />
              </details>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

interface ProductWrapperProps {
  children: ReactNode;
  product: {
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
  };
}

export function ProductWrapper({ children, product }: ProductWrapperProps) {
  const { product: createProduct } = useStructuredData();
  const structuredData = createProduct(product);

  return (
    <>
      <StructuredDataScript data={structuredData} />
      <div itemScope itemType="https://schema.org/Product">
        {children}
      </div>
    </>
  );
}

interface OpenGraphImageProps {
  title: string;
  description?: string;
  template?: string;
  width?: number;
  height?: number;
}

export function OpenGraphImage({ 
  title, 
  description, 
  template = 'default',
  width = 1200,
  height = 630 
}: OpenGraphImageProps) {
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

  const imageUrl = `${baseUrl}/api/og?${params.toString()}`;

  return (
    <>
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:width" content={width.toString()} />
      <meta property="og:image:height" content={height.toString()} />
      <meta name="twitter:image" content={imageUrl} />
    </>
  );
}

interface SEOMonitorProps {
  onIssueDetected?: (issues: Array<{ type: string; message: string }>) => void;
}

export function SEOMonitor({ onIssueDetected }: SEOMonitorProps) {
  React.useEffect(() => {
    if (typeof window === 'undefined' || process.env.NODE_ENV === 'production') {
      return;
    }

    const issues: Array<{ type: string; message: string }> = [];

    // Check for missing title
    if (!document.title || document.title.trim() === '') {
      issues.push({ type: 'error', message: 'Missing page title' });
    }

    // Check for missing meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription || !metaDescription.getAttribute('content')) {
      issues.push({ type: 'error', message: 'Missing meta description' });
    }

    // Check for missing canonical URL
    const canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      issues.push({ type: 'warning', message: 'Missing canonical URL' });
    }

    // Check for missing Open Graph image
    const ogImage = document.querySelector('meta[property="og:image"]');
    if (!ogImage) {
      issues.push({ type: 'warning', message: 'Missing Open Graph image' });
    }

    if (issues.length > 0) {
      console.group('🔍 SEO Issues Detected');
      issues.forEach(issue => {
        const method = issue.type === 'error' ? 'error' : 'warn';
        console[method](`${issue.type.toUpperCase()}: ${issue.message}`);
      });
      console.groupEnd();

      onIssueDetected?.(issues);
    }
  }, [onIssueDetected]);

  return null;
}