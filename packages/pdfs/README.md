# @repo/pdfs

PDF generation package for the Blueprint Turborepo application. This package provides comprehensive PDF generation functionality with advanced template rendering, browser pooling, intelligent caching, and support for multiple document types including invoices, credit notes, payment reminders, and standard documents.

## Purpose

This package handles PDF generation and provides:

- **Template-based PDF Generation**: Dynamic PDF creation using Nunjucks templates
- **Multi-document Support**: Invoice, Credit Note, Payment Reminder, and Standard document types
- **Advanced Browser Management**: Playwright-based browser pooling with automatic recycling
- **Intelligent Caching**: LRU cache with TTL for compiled templates and assets
- **Multi-page Document Handling**: Automatic page combination with different headers/footers
- **Security Features**: Request interception, path traversal prevention, and XSS protection
- **Performance Optimization**: Browser/page pooling, template caching, and concurrent request handling

## Structure

```
src/
├── configs/              # Configuration settings
│   └── index.ts            # PDF generation config
├── interfaces/           # TypeScript types
│   └── index.ts            # PDF interfaces
├── processors/           # Core PDF logic
│   ├── __test__/           # Test files
│   │   ├── exportPdf.test.ts         # PDF generation tests
│   │   ├── renderPdfTemplate.test.ts # Template rendering tests
│   │   └── mocks/                    # Test data
│   │       └── testData.mock.ts        # Mock data
│   ├── exportPdf.ts       # PDF generation
│   ├── renderPdfTemplate.ts # Template rendering
│   ├── mergePdf.ts        # PDF merging
│   └── index.ts
├── scripts/              # Example scripts
│   ├── script.ts           # Main script
│   ├── scriptInvoice.ts    # Invoice example
│   ├── scriptCreditNote.ts # Credit note example
│   ├── scriptPaymentReminder.ts # Payment reminder example
│   └── scriptStandard.ts  # Standard document example
├── templates/            # HTML templates
│   ├── base.html           # Base template
│   ├── components/         # Template components
│   │   ├── documentInfo.html   # Document info
│   │   ├── footer.html         # Footer component
│   │   ├── header.html         # Header component
│   │   ├── invoiceDetails.html # Invoice details
│   │   ├── logo.html           # Logo component
│   │   ├── recipient.html      # Recipient info
│   │   ├── shipping-address.html # Shipping address
│   │   └── style.css           # Styles
│   └── contents/           # Document content
│       ├── invoice.html          # Invoice content
│       ├── paymentReminder.html  # Payment reminder content
│       └── standard.html         # Standard content
└── utils/                # Helper functions
    ├── helpers.ts          # General helpers
    ├── playwright.ts       # Browser utilities
    ├── security.ts         # Security utilities
    └── index.ts
```

## Key Features

### Browser Management
- **Browser Pooling**: Reuses Playwright browser instances for performance
- **Page Pooling**: Maintains a pool of browser pages to avoid creation overhead
- **Automatic Recycling**: Recycles browsers based on age (1 hour) or usage count (1000 PDFs)
- **Resource Cleanup**: Automatic cleanup of browser resources and memory management

### Intelligent Caching
- **LRU Cache**: Least Recently Used cache with configurable size (100 entries)
- **TTL Support**: 8-hour Time-To-Live for cached templates and assets
- **Version Hashing**: SHA-256 based cache invalidation when templates change
- **In-flight Deduplication**: Prevents duplicate template compilation

### Template System
- **Nunjucks Integration**: Powerful template engine with custom filters
- **Component Architecture**: Modular header, footer, and content components
- **CSS Variables**: Configurable styling through CSS custom properties
- **Security**: XSS prevention through automatic HTML escaping

### Document Types
- **Invoice**: Full invoice generation with payment details and QR codes
- **Credit Note**: Credit note generation with reference to original invoices (uses invoice template)
- **Payment Reminder**: Payment reminder with bank details and QR codes
- **Standard**: Generic document template for custom content

## Installation

```bash
bun install
```

## Basic Usage

### Generate Invoice PDF

```typescript
import { renderPdfTemplate, exportPdf } from "@repo/pdfs/processors";

const invoiceData = {
  template: {
    contentFileName: "invoice" as const,
    contentVariables: {
      sellerDetails: {
        companyName: "Acme Corporation",
        streetAddress: "123 Business St",
        postalCode: "12345",
        city: "Business City",
        country: "Germany",
        vatId: "DE123456789",
        bank: "Deutsche Bank",
        iban: "DE89370400440532013000",
        bic: "DEUTDEFF",
        paymentMethod: "SEPA",
        invoiceQrCode: "data:image/png;base64,..."
      },
      buyerDetails: {
        companyName: "Client Corp",
        firstName: "John",
        surName: "Doe",
        streetAddress: "456 Client Ave",
        city: "Client City",
        postalCode: "67890",
        country: "Germany"
      },
      invoiceDetails: {
        invoiceNumber: "INV-2024-001",
        invoiceDate: "2024-01-15",
        dueDate: "2024-02-15",
        clientNumber: "CLIENT-001",
        orderNumber: "ORDER-001",
        contact: "billing@acme.com"
      },
      invoiceLineItems: [
        {
          position: "1",
          description: "Premium Software License",
          quantity: "1",
          unitPrice: "999.00",
          discount: "0%",
          vatRate: "19%",
          lineTotal: "999.00"
        }
      ]
    }
  },
  pdfFormat: "portrait" as const
};

// Render template
const renderResult = await renderPdfTemplate({
  template: invoiceData.template
});

// Generate PDF
const pdfBuffer = await exportPdf({
  template: invoiceData.template,
  pdfFormat: invoiceData.pdfFormat,
  renderResult
});

// pdfBuffer contains the generated PDF as Buffer
```

### Generate Standard Document PDF

```typescript
const standardData = {
  template: {
    contentFileName: "standard" as const,
    contentVariables: {
      logoUrl: "data:image/png;base64,...",
      sellerDetails: {
        companyName: "Tech Solutions",
        streetAddress: "789 Tech Blvd",
        city: "Tech City",
        postalCode: "11111",
        country: "Germany"
      },
      documentType: "Certificate",
      documentReferenceNumber: "CERT-2024-001",
      headerDetails: [
        { label: "Issue Date", value: "2024-01-15" },
        { label: "Valid Until", value: "2025-01-15" },
        { label: "Certificate Type", value: "SSL Certificate" }
      ],
      contentHeading: "SSL Certificate",
      contentBody: "This certificate validates the security of your website..."
    }
  },
  pdfFormat: "portrait" as const
};

const renderResult = await renderPdfTemplate({
  template: standardData.template
});
const pdfBuffer = await exportPdf({
  template: standardData.template,
  pdfFormat: standardData.pdfFormat,
  renderResult
});
```

## Configuration

### PDF Generation Settings

```typescript
// Default configuration in configs/index.ts
const pdfConfig = {
  // Browser Management
  MAX_BROWSER_AGE_MS: 60 * 60 * 1000,     // 1 hour browser lifetime
  MAX_BROWSER_USAGE: 1000,                 // Recycle after 1000 PDFs
  MAX_PAGE_POOL_SIZE: 100,                 // Maximum pooled pages
  
  // PDF Settings
  FORMAT: "A4",
  ORIENTATION: {
    PORTRAIT: "portrait",
    LANDSCAPE: "landscape"
  },
  PDF_OPTIONS: {
    printBackground: true,
    preferCSSPageSize: true,
    displayHeaderFooter: true
  },
  
  // Browser Settings
  BROWSER: {
    HEADLESS: true
  },
  
  // Cache Configuration
  CACHE: {
    MAX_SIZE: 100,                         // LRU cache size
    TTL_MS: 8 * 60 * 60 * 1000            // 8 hour TTL
  },
  
  // Template Settings
  SINGLE_PAGE_THRESHOLD: 1000,             // Single vs multi-page detection
  TIMEZONE: 'Europe/Zurich',
  
  // CSS Variables for styling
  cssVariables: {
    "--font-family": "Inter",
    "--font-size-16": "16px",
    "--color-primary": "#ea4343",
    "--text-primary": "#707070"
    // ... more variables
  }
};
```

## Template Variables

### Invoice Template Variables

```typescript
interface InvoiceContentVariables {
  contentFileName: "invoice";
  logoUrl?: string;
  sellerDetails?: {
    companyName?: string;
    streetAddress?: string;
    postalCode?: string;
    city?: string;
    phone?: string;
    country?: string;
    vatId?: string;
    bank?: string;
    iban?: string;
    bic?: string;
    paymentMethod?: "SEPA" | "invoiceSettled";
    invoiceQrCode?: string;
  };
  buyerDetails?: {
    companyName?: string;
    firstName?: string;
    surName?: string;
    streetAddress?: string;
    houseNumber?: string;
    postalCode?: string;
    city?: string;
    country?: string;
    vatId?: string;
  };
  shippingAddress?: {
    companyName?: string;
    firstName?: string;
    surName?: string;
    streetAddress?: string;
    houseNumber?: string;
    postalCode?: string;
    city?: string;
    country?: string;
  };
  invoiceDetails?: {
    invoiceNumber?: string;
    invoiceDate?: string;
    dueDate?: string;
    clientNumber?: string;
    orderNumber?: string;
    contact?: string;
  };
  invoiceLineItems?: Array<{
    position?: string;
    description?: string;
    quantity?: string;
    unitPrice?: string;
    discount?: string;
    vatRate?: string;
    lineTotal?: string;
  }>;
}
```

### Standard Template Variables

```typescript
interface StandardContentVariables {
  contentFileName: "standard";
  logoUrl?: string;
  sellerDetails?: {
    companyName?: string;
    streetAddress?: string;
    postalCode?: string;
    city?: string;
    country?: string;
    invoiceQrCode?: string;
  };
  buyerDetails?: {
    companyName?: string;
    firstName?: string;
    surName?: string;
    streetAddress?: string;
    city?: string;
    postalCode?: string;
    country?: string;
  };
  documentType?: string;
  documentReferenceNumber?: string;
  headerDetails?: Array<{
    label: string;
    value: string;
  }>;
  contentHeading?: string;
  contentBody?: string;
}
```

```typescript
// Multi-page handling is automatic
const renderResult = await renderPdfTemplate(templateData);
const pdfBuffer = await exportPdf({
  template: templateData.template,
  pdfFormat: "portrait",
  renderResult
});
// Returns combined PDF with proper headers/footers
```

## Security Features

### Request Interception
- Blocks external HTTP/HTTPS requests during PDF generation
- Allows data URLs and inline resources
- Prevents external resource loading for security

### Path Traversal Prevention
- Validates template file names
- Prevents directory traversal attacks
- Secure path resolution for template files

### XSS Prevention
- Automatic HTML escaping in templates
- Nunjucks autoescape enabled by default
- Safe handling of user input in templates

## Performance Features

### Browser Pooling
- Reuses browser instances across requests
- Automatic browser recycling based on age/usage
- Page pooling for reduced overhead

### Template Caching
- LRU cache with TTL for compiled templates
- Version-based cache invalidation
- In-flight deduplication for concurrent requests

### Concurrent Handling
- Supports multiple simultaneous PDF generations
- Efficient resource sharing
- Automatic load balancing

## Testing

The package includes comprehensive test suites:

```bash
# Run all tests
bun test

# Run specific test suites
bun test src/processors/__test__/exportPdf.test.ts
bun test src/processors/__test__/renderPdfTemplate.test.ts

# Run with timeout for longer tests
bun test
```

### Test Coverage

- **Browser Lifecycle Tests**: Browser pooling, page management, recycling
- **PDF Generation Tests**: Core PDF creation, formats, options
- **Template Rendering Tests**: Template compilation, caching, variables
- **Security Tests**: Path traversal prevention, XSS protection, request interception
- **Cache Management Tests**: LRU eviction, TTL expiration, concurrent access
- **Multi-page Tests**: Page combination, header/footer handling

## Development Scripts

```bash
# Test invoice generation
bun run src/scripts/scriptInvoice.ts

# Test credit note generation
bun run src/scripts/scriptCreditNote.ts

# Test payment reminder generation
bun run src/scripts/scriptPaymentReminder.ts

# Test standard document generation
bun run src/scripts/scriptStandard.ts

# Run main test script
bun run src/scripts/script.ts
```

## Dependencies

This package relies on:

- **playwright-chromium** - Browser automation for PDF generation
- **nunjucks** - Template engine for HTML rendering
- **pdf-lib** - PDF manipulation and merging
- **libsodium-wrappers** - Cryptographic hashing for cache keys

## Environment Variables

No specific environment variables are required, but the package integrates with shared configurations from `@repo/shared`.

## Error Handling

The package includes comprehensive error handling:

```typescript
try {
  const renderResult = await renderPdfTemplate(templateData);
  const pdfBuffer = await exportPdf({
    template: templateData.template,
    pdfFormat: "portrait",
    renderResult
  });
} catch (error) {
  if (error.message.includes("Failed to generate PDF")) {
    // Handle PDF generation errors
  } else if (error.message.includes("Invalid template")) {
    // Handle template validation errors
  } else if (error.message.includes("External resources are not allowed")) {
    // Handle security policy violations
  } else {
    // Handle other errors
  }
}
```

## Contributing

When adding new templates or features:

1. Add new templates in `src/templates/contents/`
2. Update interfaces in `src/interfaces/index.ts`
3. Add processor logic in `src/processors/`
4. Create test scripts in `src/scripts/`
5. Add comprehensive tests in `src/processors/__test__/`
6. Update configuration if needed in `src/configs/index.ts`

## Performance Considerations

- **Memory Management**: Browser instances are automatically recycled
- **Cache Efficiency**: LRU cache with TTL prevents memory leaks
- **Resource Cleanup**: Automatic cleanup of pages and browser resources
- **Concurrent Limits**: Configurable limits prevent resource exhaustion
- **Template Optimization**: Compiled templates are cached for reuse

The package is designed for high-performance PDF generation in production environments with automatic resource management and intelligent caching.