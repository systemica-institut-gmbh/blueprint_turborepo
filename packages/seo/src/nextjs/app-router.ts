import type { Metadata, ResolvingMetadata } from "next";
import type { SEOConfig, OpenGraphImage } from "../types";
import { MetaManager } from "../core/meta-manager";
import { EnvironmentManager } from "../core/environment";

export interface GenerateMetadataProps {
    params: Promise<{ [key: string]: string | string[] }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export function createMetadata(config: SEOConfig): Metadata {
    const metaManager = MetaManager.getInstance();
    const environmentManager = EnvironmentManager.getInstance();
    const seo = metaManager.generateSEO(config);

    const metadata: Metadata = {
        title: seo.title,
    };

    // Find description in meta tags
    const descriptionTag = seo.metaTags.find((tag) => tag.name === "description");
    if (descriptionTag) {
        metadata.description = descriptionTag.content;
    }

    // Find keywords in meta tags
    const keywordsTag = seo.metaTags.find((tag) => tag.name === "keywords");
    if (keywordsTag) {
        metadata.keywords = keywordsTag.content.split(", ");
    }

    // Find robots in meta tags
    const robotsTag = seo.metaTags.find((tag) => tag.name === "robots");
    if (robotsTag) {
        metadata.robots = robotsTag.content;
    }

    // Find canonical in link tags
    const canonicalTag = seo.linkTags.find((tag) => tag.rel === "canonical");
    if (canonicalTag?.href) {
        metadata.alternates = {
            canonical: canonicalTag.href,
        };
    }

    // Open Graph
    const ogTags = seo.metaTags.filter((tag) => tag.property?.startsWith("og:"));
    if (ogTags.length > 0) {
        metadata.openGraph = {};

        const ogTitle = ogTags.find((tag) => tag.property === "og:title");
        if (ogTitle) metadata.openGraph.title = ogTitle.content;

        const ogDescription = ogTags.find((tag) => tag.property === "og:description");
        if (ogDescription) metadata.openGraph.description = ogDescription.content;

        const ogUrl = ogTags.find((tag) => tag.property === "og:url");
        if (ogUrl && ogUrl.content) metadata.openGraph.url = ogUrl.content;

        const ogSiteName = ogTags.find((tag) => tag.property === "og:site_name");
        if (ogSiteName) metadata.openGraph.siteName = ogSiteName.content;

        const ogType = ogTags.find((tag) => tag.property === "og:type");
        if (ogType) {
            (metadata.openGraph as any).type = ogType.content;
        }

        const ogLocale = ogTags.find((tag) => tag.property === "og:locale");
        if (ogLocale) metadata.openGraph.locale = ogLocale.content;

        // Open Graph images
        const ogImages = ogTags.filter((tag) => tag.property === "og:image");
        if (ogImages.length > 0) {
            metadata.openGraph.images = ogImages.map((img) => {
                const width = ogTags.find((tag) => tag.property === "og:image:width")?.content;
                const height = ogTags.find((tag) => tag.property === "og:image:height")?.content;
                const alt = ogTags.find((tag) => tag.property === "og:image:alt")?.content;

                return {
                    url: img.content,
                    width: width ? parseInt(width) : undefined,
                    height: height ? parseInt(height) : undefined,
                    alt,
                };
            });
        }
    }

    // Twitter
    const twitterTags = seo.metaTags.filter((tag) => tag.name?.startsWith("twitter:"));
    if (twitterTags.length > 0) {
        metadata.twitter = {};

        const twitterCard = twitterTags.find((tag) => tag.name === "twitter:card");
        if (twitterCard) {
            (metadata.twitter as any).card = twitterCard.content;
        }

        const twitterSite = twitterTags.find((tag) => tag.name === "twitter:site");
        if (twitterSite && twitterSite.content) {
            metadata.twitter.site = twitterSite.content;
        }

        const twitterCreator = twitterTags.find((tag) => tag.name === "twitter:creator");
        if (twitterCreator && twitterCreator.content) {
            metadata.twitter.creator = twitterCreator.content;
        }

        const twitterTitle = twitterTags.find((tag) => tag.name === "twitter:title");
        if (twitterTitle) metadata.twitter.title = twitterTitle.content;

        const twitterDescription = twitterTags.find((tag) => tag.name === "twitter:description");
        if (twitterDescription) metadata.twitter.description = twitterDescription.content;

        const twitterImages = twitterTags.filter((tag) => tag.name === "twitter:image");
        if (twitterImages.length > 0) {
            metadata.twitter.images = twitterImages.map((img) => img.content);
        }
    }

    // Icons (favicons)
    const iconTags = seo.linkTags.filter((tag) => ["icon", "apple-touch-icon", "mask-icon"].includes(tag.rel));
    if (iconTags.length > 0) {
        metadata.icons = {};

        const favicon = iconTags.find((tag) => tag.rel === "icon" && tag.href?.endsWith(".ico"));
        if (favicon?.href) {
            metadata.icons.icon = favicon.href;
        }

        const appleTouchIcon = iconTags.find((tag) => tag.rel === "apple-touch-icon");
        if (appleTouchIcon?.href) {
            metadata.icons.apple = appleTouchIcon.href;
        }

        const maskIcon = iconTags.find((tag) => tag.rel === "mask-icon");
        if (maskIcon?.href) {
            metadata.icons.other = [
                {
                    rel: "mask-icon",
                    url: maskIcon.href,
                    color: maskIcon.color,
                },
            ];
        }
    }

    // Manifest
    const manifestTag = seo.linkTags.find((tag) => tag.rel === "manifest");
    if (manifestTag?.href) {
        metadata.manifest = manifestTag.href;
    }

    return metadata;
}

// ✅ Factory function - no changes needed, just passes props through
export function generateMetadataFactory(
    configFactory: (props: GenerateMetadataProps) => SEOConfig | Promise<SEOConfig>
) {
    return async function generateMetadata(props: GenerateMetadataProps, parent: ResolvingMetadata): Promise<Metadata> {
        const config = await configFactory(props);
        const parentMetadata = await parent;

        const metadata = createMetadata(config);

        // Merge with parent metadata
        return {
            ...parentMetadata,
            ...metadata,
            openGraph: {
                ...parentMetadata.openGraph,
                ...metadata.openGraph,
            },
            twitter: {
                ...parentMetadata.twitter,
                ...metadata.twitter,
            },
        } as Metadata;
    };
}

export function createStaticMetadata(config: SEOConfig): Metadata {
    return createMetadata(config);
}

// Helper for dynamic OG images
export function createOGImageMetadata(
    title: string,
    options: {
        description?: string;
        template?: string;
        width?: number;
        height?: number;
    } = {}
): Pick<Metadata, "openGraph" | "twitter"> {
    const { description, template = "default", width = 1200, height = 630 } = options;

    const params = new URLSearchParams({
        title: title.slice(0, 100),
        template,
        width: width.toString(),
        height: height.toString(),
    });

    if (description) {
        params.set("description", description.slice(0, 160));
    }

    const imageUrl = `/api/og?${params.toString()}`;

    return {
        openGraph: {
            images: [
                {
                    url: imageUrl,
                    width,
                    height,
                    alt: title,
                },
            ],
        },
        twitter: {
            images: [imageUrl],
        },
    };
}

// Layout metadata helper
export function createLayoutMetadata(config: {
    siteName: string;
    description: string;
    url?: string;
    locale?: string;
    type?: "website" | "article";
}): Metadata {
    const environmentManager = EnvironmentManager.getInstance();
    const baseUrl = config.url || environmentManager.getBaseUrl();

    return {
        metadataBase: new URL(baseUrl),
        title: {
            template: `%s | ${config.siteName}`,
            default: config.siteName,
        },
        description: config.description,
        openGraph: {
            type: config.type || "website",
            locale: config.locale || "en_US",
            url: baseUrl,
            siteName: config.siteName,
            description: config.description,
        },
        twitter: {
            card: "summary_large_image",
        },
        robots: {
            index: environmentManager.isProduction(),
            follow: true,
        },
    };
}

// Article metadata helper
export function createArticleMetadata(article: {
    title: string;
    description: string;
    publishedTime: string;
    modifiedTime?: string;
    authors: string[];
    section?: string;
    tags?: string[];
    images?: string[];
}): Metadata {
    return {
        title: article.title,
        description: article.description,
        openGraph: {
            type: "article",
            title: article.title,
            description: article.description,
            publishedTime: article.publishedTime,
            modifiedTime: article.modifiedTime,
            authors: article.authors,
            section: article.section,
            tags: article.tags,
            images: article.images,
        },
        twitter: {
            card: "summary_large_image",
            title: article.title,
            description: article.description,
            images: article.images,
        },
    };
}

// Product metadata helper
export function createProductMetadata(product: {
    name: string;
    description: string;
    images: string[];
    price?: string;
    currency?: string;
    availability?: "in_stock" | "out_of_stock" | "preorder";
    brand?: string;
}): Metadata {
    return {
        title: product.name,
        description: product.description,
        openGraph: {
            type: "website",
            title: product.name,
            description: product.description,
            images: product.images.map((img) => ({ url: img })),
        },
        twitter: {
            card: "summary_large_image",
            title: product.name,
            description: product.description,
            images: product.images,
        },
    };
}
