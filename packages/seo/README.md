# @repo/seo

A comprehensive SEO toolkit for modern web applications with support for React, Next.js, Vue.js, and Node.js.

## Features

- 🎯 **Smart SEO Management** - Automated meta tags, Open Graph, and Twitter Cards
- 📊 **Structured Data** - JSON-LD schema generation with validation
- 🗺️ **Sitemap Generation** - XML sitemaps with robots.txt support
- 🚀 **Performance Optimization** - Resource hints, critical CSS, lazy loading
- ⚛️ **Framework Integration** - First-class support for React, Next.js, and Vue.js
- 🛠️ **CLI Tools** - Command-line utilities for analysis and optimization
- 🌍 **Environment Aware** - Automatic configuration based on deployment environment

## Installation

```bash
npm install @repo/seo
# or
yarn add @repo/seo
```

## Quick Start

### Basic Usage

```javascript
import { SEO } from '@repo/seo';

const seo = new SEO();

// Generate SEO metadata
const metadata = seo.generate({
  title: 'My Awesome Website',
  description: 'The best website on the internet',
  canonical: 'https://mysite.com',
  openGraph: {
    type: 'website',
    images: [{
      url: 'https://mysite.com/og-image.jpg',
      width: 1200,
      height: 630
    }]
  }
});

console.log(metadata.title); // "My Awesome Website"
console.log(metadata.metaTags); // Array of meta tag objects
```

### React Integration

```jsx
import { SEOHead, SEOProvider } from '@repo/seo/react';

// App-level configuration
function App() {
  const globalSEOConfig = {
    titleTemplate: '%s | My Site',
    openGraph: {
      siteName: 'My Site',
      locale: 'en_US'
    }
  };

  return (
    <SEOProvider config={globalSEOConfig}>
      <HomePage />
    </SEOProvider>
  );
}

// Page-level SEO
function HomePage() {
  const pageConfig = {
    title: 'Home',
    description: 'Welcome to our homepage',
  };

  return (
    <>
      <SEOHead config={pageConfig} />
      <main>
        <h1>Welcome!</h1>
      </main>
    </>
  );
}
```

### Next.js App Router

```jsx
// app/layout.tsx
import { createLayoutMetadata } from '@repo/seo/nextjs';

export const metadata = createLayoutMetadata({
  siteName: 'My Next.js App',
  description: 'Built with Next.js and @repo/seo',
  url: 'https://mynextapp.com'
});

// app/blog/[slug]/page.tsx
import { generateMetadataFactory } from '@repo/seo/nextjs';

export const generateMetadata = generateMetadataFactory(
  async ({ params }) => {
    const post = await getPost(params.slug);
    return {
      title: post.title,
      description: post.excerpt,
      openGraph: {
        type: 'article',
        images: [{ url: post.featuredImage }]
      }
    };
  }
);
```

### Vue.js Integration

```vue
<template>
  <div>
    <h1>{{ title }}</h1>
  </div>
</template>

<script>
import { useSEO } from '@repo/seo/vue';

export default {
  setup() {
    const title = 'Vue SEO Example';
    
    const { updateSEO } = useSEO({
      title,
      description: 'SEO in Vue is easy!',
      canonical: 'https://vue-app.com/example'
    });

    return { title };
  }
};
</script>
```

## CLI Usage

The library includes powerful CLI tools for SEO analysis and optimization.

### Generate Sitemap

```bash
# Generate sitemap from configuration
npx @repo/seo generate-sitemap --config seo.config.js --output public

# Override base URL
npx @repo/seo generate-sitemap --url https://mysite.com --output public

# Dry run (preview without writing files)
npx @repo/seo generate-sitemap --config seo.config.js --dry-run
```

### Analyze SEO

```bash
# Analyze a webpage
npx @repo/seo analyze --url https://mysite.com

# Generate HTML report
npx @repo/seo analyze --url https://mysite.com --format html --output report.html

# Generate JSON report
npx @repo/seo analyze --url https://mysite.com --format json --output report.json
```

## Configuration

Create a `seo.config.js` file in your project root:

```javascript
module.exports = {
  title: 'My Website',
  titleTemplate: '%s | My Website',
  description: 'Default site description',
  canonical: {
    strategy: 'environment-aware',
    trailingSlash: false
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'My Website',
    images: [{
      url: 'https://mysite.com/default-og.jpg',
      width: 1200,
      height: 630
    }]
  },
  twitter: {
    card: 'summary_large_image',
    site: '@mysite'
  },
  sitemap: {
    baseUrl: 'https://mysite.com',
    excludePaths: ['/admin/*', '/api/*'],
    generateRobotsTxt: true
  },
  favicon: {
    ico: '/favicon.ico',
    svg: '/favicon.svg',
    appleTouchIcon: '/apple-touch-icon.png',
    themeColor: '#000000'
  }
};
```

## Structured Data

Generate JSON-LD structured data easily:

```javascript
import { SEO } from '@repo/seo';

const seo = new SEO();

// Organization data
const orgData = seo.createStructuredData().organization({
  name: 'My Company',
  url: 'https://mycompany.com',
  logo: 'https://mycompany.com/logo.png',
  contactPoint: {
    telephone: '+1-555-123-4567',
    contactType: 'Customer Service'
  }
});

// Article data
const articleData = seo.createStructuredData().article({
  headline: 'How to Use SEO Library',
  datePublished: '2024-01-15T08:00:00Z',
  author: { name: 'John Doe' },
  publisher: { name: 'My Company', logo: 'https://mycompany.com/logo.png' }
});

// Use in your SEO config
const config = {
  title: 'Article Title',
  structuredData: [orgData, articleData]
};
```

## Presets

Quick setup with pre-configured presets:

```javascript
import { presets } from '@repo/seo';

// Blog preset
const blogConfig = presets.blog({
  siteName: 'My Blog',
  description: 'Thoughts and tutorials',
  url: 'https://myblog.com',
  social: {
    twitter: '@myblog'
  }
});

// E-commerce preset
const shopConfig = presets.ecommerce({
  siteName: 'My Shop',
  description: 'Quality products online',
  url: 'https://myshop.com'
});

// Landing page preset
const landingConfig = presets.landingPage({
  siteName: 'Product Landing',
  description: 'Amazing product that solves problems',
  features: ['Fast', 'Reliable', 'Secure']
});
```

## Environment Detection

The library automatically detects your environment and adjusts SEO settings:

- **Development**: `noindex,nofollow` robots, localhost URLs
- **Staging**: `noindex,nofollow` robots, staging URLs  
- **Production**: `index,follow` robots, production URLs

```javascript
import { getEnvironment, isProduction } from '@repo/seo';

const env = getEnvironment();
console.log(env.isProduction); // true in production

if (isProduction()) {
  // Production-only SEO features
}
```

## Performance Features

Optimize loading performance with built-in hints:

```javascript
const config = {
  title: 'Fast Loading Page',
  performance: {
    preload: ['/fonts/main.woff2'], // Critical resources
    prefetch: ['/api/user-data'], // Future navigation
    dns: ['fonts.googleapis.com'], // External domains
    lazyImages: true, // Lazy load images
    criticalCss: true // Inline critical CSS
  }
};
```

## TypeScript Support

Full TypeScript support with comprehensive types:

```typescript
import { SEOConfig, GeneratedSEO } from '@repo/seo';

const config: SEOConfig = {
  title: 'TypeScript Page',
  description: 'Fully typed SEO configuration',
  openGraph: {
    type: 'website',
    images: [{
      url: 'https://example.com/image.jpg',
      width: 1200,
      height: 630,
      alt: 'Page image'
    }]
  }
};

const seo = new SEO();
const metadata: GeneratedSEO = seo.generate(config);
```

## API Reference

### Core Classes

- `SEO` - Main SEO management class
- `MetaManager` - Meta tag generation and validation
- `StructuredDataManager` - JSON-LD structured data
- `SitemapGenerator` - XML sitemap generation
- `EnvironmentManager` - Environment detection

### React Components

- `<SEOHead>` - Renders SEO tags in document head
- `<SEOProvider>` - Context provider for global config
- `<Breadcrumb>` - SEO-friendly breadcrumb navigation
- `<StructuredDataScript>` - JSON-LD script tag

### Next.js Utilities

- `createMetadata()` - Convert config to Next.js metadata
- `generateMetadataFactory()` - Dynamic metadata generation
- `createLayoutMetadata()` - Layout-level metadata
- `createSEOMiddleware()` - SEO-focused middleware

### CLI Commands

- `generate-sitemap` - Create XML sitemaps
- `analyze` - SEO analysis and reporting
- `build-optimize` - Build output optimization

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT © YourOrg

## Support

- 📖 [Documentation](https://github.com/yourorg/seo/docs)
- 🐛 [Issue Tracker](https://github.com/yourorg/seo/issues)
- 💬 [Discussions](https://github.com/yourorg/seo/discussions)