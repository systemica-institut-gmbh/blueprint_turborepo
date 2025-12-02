import type { NextSeoProps } from "next-seo";
import type { SEOConfig } from "../types";
import { MetaManager } from "../core/meta-manager";
import { EnvironmentManager } from "../core/environment";

// Create a more flexible interface that extends NextSeoProps
interface ExtendedNextSeoProps extends Partial<NextSeoProps> {
  title?: string;
  description?: string;
  canonical?: string;
  noindex?: boolean;
  nofollow?: boolean;
  openGraph?: {
    type?: string;
    title?: string;
    description?: string;
    url?: string;
    site_name?: string;
    locale?: string;
    images?: Array<{
      url: string;
      width?: number;
      height?: number;
      alt?: string;
    }>;
    article?: {
      publishedTime?: string;
      modifiedTime?: string;
      authors?: string[];
      section?: string;
      tags?: string[];
    };
  };
  twitter?: {
    cardType?: string;
    site?: string;
    handle?: string;
  };
  additionalMetaTags?: Array<{
    name: string;
    content: string;
  }>;
  additionalLinkTags?: Array<{
    rel: string;
    href: string;
    type?: string;
    sizes?: string;
    color?: string;
    as?: string;
    crossOrigin?: string;
  }>;
}

export function createNextSeoConfig(config: SEOConfig): ExtendedNextSeoProps {
  const metaManager = MetaManager.getInstance();
  const environmentManager = EnvironmentManager.getInstance();
  const seo = metaManager.generateSEO(config);

  const nextSeoConfig: ExtendedNextSeoProps = {};

  // Title
  if (seo.title) {
    nextSeoConfig.title = seo.title;
  }

  // Description
  const descriptionTag = seo.metaTags.find((tag) => tag.name === "description");
  if (descriptionTag) {
    nextSeoConfig.description = descriptionTag.content;
  }

  // Canonical URL
  const canonicalTag = seo.linkTags.find((tag) => tag.rel === "canonical");
  if (canonicalTag?.href) {
    nextSeoConfig.canonical = canonicalTag.href;
  }

  // Robots
  const robotsTag = seo.metaTags.find((tag) => tag.name === "robots");
  if (robotsTag) {
    nextSeoConfig.noindex = robotsTag.content.includes("noindex");
    nextSeoConfig.nofollow = robotsTag.content.includes("nofollow");
  }

  // Open Graph
  const ogTags = seo.metaTags.filter((tag) => tag.property?.startsWith("og:"));
  if (ogTags.length > 0) {
    nextSeoConfig.openGraph = {};

    const ogTitle = ogTags.find((tag) => tag.property === "og:title");
    if (ogTitle) nextSeoConfig.openGraph.title = ogTitle.content;

    const ogDescription = ogTags.find(
      (tag) => tag.property === "og:description"
    );
    if (ogDescription)
      nextSeoConfig.openGraph.description = ogDescription.content;

    const ogUrl = ogTags.find((tag) => tag.property === "og:url");
    if (ogUrl) nextSeoConfig.openGraph.url = ogUrl.content;

    const ogSiteName = ogTags.find((tag) => tag.property === "og:site_name");
    if (ogSiteName) nextSeoConfig.openGraph.site_name = ogSiteName.content;

    const ogType = ogTags.find((tag) => tag.property === "og:type");
    if (ogType) {
      nextSeoConfig.openGraph.type = ogType.content;
    }

    const ogLocale = ogTags.find((tag) => tag.property === "og:locale");
    if (ogLocale) nextSeoConfig.openGraph.locale = ogLocale.content;

    // Open Graph images
    const ogImages = ogTags.filter((tag) => tag.property === "og:image");
    if (ogImages.length > 0) {
      nextSeoConfig.openGraph.images = ogImages.map((img) => {
        const width = ogTags.find(
          (tag) => tag.property === "og:image:width"
        )?.content;
        const height = ogTags.find(
          (tag) => tag.property === "og:image:height"
        )?.content;
        const alt = ogTags.find(
          (tag) => tag.property === "og:image:alt"
        )?.content;

        return {
          url: img.content,
          width: width ? parseInt(width, 10) : undefined,
          height: height ? parseInt(height, 10) : undefined,
          alt,
        };
      });
    }
  }

  // Article-specific Open Graph - Fix: Filter directly from seo.metaTags, not from ogTags
  const articleTags = seo.metaTags.filter((tag) =>
    tag.property?.startsWith("article:")
  );
  if (articleTags.length > 0) {
    // Ensure openGraph object exists
    if (!nextSeoConfig.openGraph) {
      nextSeoConfig.openGraph = {};
    }

    nextSeoConfig.openGraph.article = {};

    const publishedTime = articleTags.find(
      (tag) => tag.property === "article:published_time"
    );
    if (publishedTime)
      nextSeoConfig.openGraph.article.publishedTime = publishedTime.content;

    const modifiedTime = articleTags.find(
      (tag) => tag.property === "article:modified_time"
    );
    if (modifiedTime)
      nextSeoConfig.openGraph.article.modifiedTime = modifiedTime.content;

    const authors = articleTags.filter(
      (tag) => tag.property === "article:author"
    );
    if (authors.length > 0) {
      nextSeoConfig.openGraph.article.authors = authors.map(
        (author) => author.content
      );
    }

    const section = articleTags.find(
      (tag) => tag.property === "article:section"
    );
    if (section) nextSeoConfig.openGraph.article.section = section.content;

    const tags = articleTags.filter((tag) => tag.property === "article:tag");
    if (tags.length > 0) {
      nextSeoConfig.openGraph.article.tags = tags.map((tag) => tag.content);
    }
  }

  // Twitter
  const twitterTags = seo.metaTags.filter((tag) =>
    tag.name?.startsWith("twitter:")
  );
  if (twitterTags.length > 0) {
    nextSeoConfig.twitter = {};

    const twitterCard = twitterTags.find((tag) => tag.name === "twitter:card");
    if (twitterCard) nextSeoConfig.twitter.cardType = twitterCard.content;

    const twitterSite = twitterTags.find((tag) => tag.name === "twitter:site");
    if (twitterSite) nextSeoConfig.twitter.site = twitterSite.content;

    const twitterCreator = twitterTags.find(
      (tag) => tag.name === "twitter:creator"
    );
    if (twitterCreator) nextSeoConfig.twitter.handle = twitterCreator.content;
  }

  // Additional meta tags
  const additionalMetaTags: { [key: string]: string } = {};

  seo.metaTags.forEach((tag) => {
    if (
      tag.name &&
      !["description", "robots"].includes(tag.name) &&
      !tag.name.startsWith("twitter:")
    ) {
      additionalMetaTags[tag.name] = tag.content;
    }
  });

  if (Object.keys(additionalMetaTags).length > 0) {
    nextSeoConfig.additionalMetaTags = Object.entries(additionalMetaTags).map(
      ([name, content]) => ({
        name,
        content,
      })
    );
  }

  // Additional link tags
  const additionalLinkTags = seo.linkTags.filter(
    (tag) => tag.rel !== "canonical" && tag.href
  );
  if (additionalLinkTags.length > 0) {
    nextSeoConfig.additionalLinkTags = additionalLinkTags.map((tag) => ({
      rel: tag.rel,
      href: tag.href!,
      type: tag.type,
      sizes: tag.sizes,
      color: tag.color,
      as: tag.as,
      crossOrigin: tag.crossorigin,
    }));
  }

  return nextSeoConfig;
}

export function createPagesRouterMetadata(config: SEOConfig) {
  const nextSeoConfig = createNextSeoConfig(config);

  return {
    nextSeoConfig,
    structuredData: config.structuredData || [],
  };
}

// Helper for dynamic pages metadata
export function createDynamicPageMetadata(
  baseConfig: SEOConfig,
  dynamicConfig: Partial<SEOConfig>
): ExtendedNextSeoProps {
  const mergedConfig = {
    ...baseConfig,
    ...dynamicConfig,
    openGraph: {
      ...baseConfig.openGraph,
      ...dynamicConfig.openGraph,
    },
    twitter: {
      ...baseConfig.twitter,
      ...dynamicConfig.twitter,
    },
  };

  return createNextSeoConfig(mergedConfig);
}

// Helper for blog post metadata
export function createBlogPostMetadata(post: {
  title: string;
  excerpt: string;
  publishedAt: string;
  updatedAt?: string;
  author: {
    name: string;
    url?: string;
  };
  slug: string;
  tags?: string[];
  category?: string;
  featuredImage?: string;
}): ExtendedNextSeoProps {
  const environmentManager = EnvironmentManager.getInstance();
  const baseUrl = environmentManager.getBaseUrl();
  const postUrl = `${baseUrl}/blog/${post.slug}`;

  return createNextSeoConfig({
    title: post.title,
    description: post.excerpt,
    canonical: postUrl,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      url: postUrl,
      images: post.featuredImage
        ? [
            {
              url: post.featuredImage,
              width: 1200,
              height: 630,
              alt: post.title,
            },
          ]
        : [],
      article: {
        publishedTime: post.publishedAt,
        modifiedTime: post.updatedAt || post.publishedAt,
        authors: [post.author.name],
        section: post.category,
        tags: post.tags,
      },
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: post.featuredImage
        ? [
            {
              url: post.featuredImage,
              alt: post.title,
            },
          ]
        : [],
    },
  });
}

// Helper for product page metadata
export function createProductMetadata(product: {
  name: string;
  description: string;
  price: number;
  currency: string;
  availability: "in_stock" | "out_of_stock" | "preorder";
  images: string[];
  brand?: string;
  sku?: string;
  rating?: {
    value: number;
    count: number;
  };
}): ExtendedNextSeoProps {
  return createNextSeoConfig({
    title: product.name,
    description: product.description,
    openGraph: {
      type: "website",
      title: product.name,
      description: product.description,
      images: product.images.map((image) => ({
        url: image,
        width: 800,
        height: 600,
        alt: product.name,
      })),
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description: product.description,
      images: product.images.map((image) => ({
        url: image,
        alt: product.name,
      })),
    },
  });
}

// Helper for category/listing pages
export function createListingMetadata(listing: {
  title: string;
  description: string;
  canonical?: string;
  totalItems?: number;
  currentPage?: number;
}): ExtendedNextSeoProps {
  let title = listing.title;
  if (listing.currentPage && listing.currentPage > 1) {
    title += ` - Page ${listing.currentPage}`;
  }

  let description = listing.description;
  if (listing.totalItems) {
    description += ` Browse ${listing.totalItems} items.`;
  }

  const config: SEOConfig = {
    title,
    description,
  };

  if (listing.canonical) {
    config.canonical = listing.canonical;
  }

  // Add noindex for paginated pages beyond page 1
  if (listing.currentPage && listing.currentPage > 1) {
    config.robots = "noindex,follow";
  }

  return createNextSeoConfig(config);
}

// Helper for search pages
export function createSearchMetadata(
  query: string,
  results?: number
): ExtendedNextSeoProps {
  const title = query ? `Search results for "${query}"` : "Search";
  let description = query
    ? `Find content related to "${query}"`
    : "Search our content";

  if (results !== undefined) {
    description += ` - ${results} results found.`;
  }

  return createNextSeoConfig({
    title,
    description,
    robots: "noindex,follow", // Don't index search result pages
  });
}
