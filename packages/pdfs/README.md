# @repo/pdfs

Enterprise-grade PDF generation package for the Blueprint Turborepo application.
Provides comprehensive PDF generation functionality with advanced template
rendering, browser pooling, intelligent caching, and support for multiple
document types including invoices, credit notes, payment reminders, and letters.

## Overview

This package handles PDF generation with enterprise-level features:

- **Template-based PDF Generation**: Dynamic PDF creation using Nunjucks
  templates with Zod validation
- **Multi-document Support**: Invoice, Credit Note, Payment Reminder, and Letter
  document types
- **Advanced Browser Management**: Playwright-based browser pooling with
  automatic recycling
- **Intelligent Caching**: LRU cache with TTL for compiled templates and assets
- **Multi-page Document Handling**: Automatic page combination with different
  headers/footers
- **Security Features**: Request interception, path traversal prevention, and
  XSS protection
- **Performance Optimization**: Browser/page pooling, template caching, and
  concurrent request handling

## Architecture

```
src/
├── index.ts                    # Main package entry point - exports public API
├── configs/                    # Configuration management
│   └── config.ts               # PDF generation settings and configuration
├── processors/                 # Core PDF processing logic
│   ├── exportPdf.ts            # PDF generation with browser pooling
│   ├── renderPdfTemplate.ts    # Template rendering and caching
│   └── mergePdf.ts             # PDF merging functionality
├── schemas/                    # Zod validation schemas
│   ├── base.ts                 # Base validation schemas
│   ├── templateParameters.ts   # Template parameter schemas and validation
│   └── documents/              # Document-specific schemas
│       ├── invoice.ts          # Invoice content validation
│       ├── creditNote.ts       # Credit note validation
│       ├── paymentReminder.ts  # Payment reminder validation
│       └── letter.ts           # Letter validation
├── templates/                  # Nunjucks HTML templates
│   ├── base.html               # Base template structure
│   ├── components/             # Reusable template components
│   │   ├── documentInfo.html   # Document information display
│   │   ├── footer.html         # Footer component
│   │   ├── footerAddon.html    # Footer addon component
│   │   ├── header.html         # Header component
│   │   ├── invoiceDetails.html # Invoice details display
│   │   ├── logo.html           # Logo component
│   │   ├── recipient.html      # Recipient information
│   │   ├── shippingAddress.html # Shipping address component
│   │   └── style.css           # Global styles
│   └── contents/               # Document content templates
│       ├── invoice.html        # Invoice content
│       ├── creditNote.html     # Credit note content
│       ├── paymentReminder.html # Payment reminder content
│       └── letter.html         # Letter content
├── types/                      # TypeScript type definitions
│   └── type.ts                 # Core types and type definitions
└── utils/                      # Utility functions
    ├── invoice.ts              # Invoice calculation utilities
    └── playwright.ts           # Browser automation utilities
```

## Installation

```bash
bun install
```

## Core Features

### Browser Management

- **Browser Pooling**: Reuses Playwright browser instances for optimal
  performance
- **Page Pooling**: Maintains a pool of browser pages to avoid creation overhead
- **Automatic Recycling**: Recycles browsers based on age (1 hour) or usage
  count (1000 PDFs)
- **Resource Cleanup**: Automatic cleanup of browser resources and memory
  management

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
- **Credit Note**: Credit note generation with reference to original invoices
- **Payment Reminder**: Payment reminder with bank details and QR codes
- **Letter**: Generic letter template for custom correspondence

## Usage

### Import Structure

The package provides a single entry point with all public APIs:

```typescript
// Import everything from the main package
import { renderPdfTemplate, exportPdf, mergePdf } from "@repo/pdfs";

// Or import specific functions
import { renderPdfTemplate } from "@repo/pdfs";
```

### Basic PDF Generation

```typescript
import { renderPdfTemplate, exportPdf } from "@repo/pdfs";

// 1. Render template
const renderResult = await renderPdfTemplate({
  template: {
    contentFileName: "invoice",
    contentVariables: {
      // ... invoice data
    },
  },
});

// 2. Generate PDF
const pdfBuffer = await exportPdf({
  template: {
    contentFileName: "invoice",
    contentVariables: {
      // ... invoice data
    },
  },
  pdfFormat: "portrait",
  renderResult,
});
```

### Invoice Generation

```typescript
import { renderPdfTemplate, exportPdf } from "@repo/pdfs";

const invoiceData = {
  template: {
    contentFileName: "invoice" as const,
    contentVariables: {
      documentDetails: {
        logoUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...",
        contact: ["billing@acme-corp.com", "+49 30 1234567"],
        qrCode: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...",
      },
      sellerDetails: {
        company: "Acme Corporation GmbH",
        firstname: "Hans",
        surname: "Müller",
        streetAddress: "Friedrichstrasse 123",
        postalCode: "10117",
        city: "Berlin",
        country: "Germany",
        vatId: "DE276543210",
      },
      buyerDetails: {
        company: "Globex AG",
        firstname: "Sophie",
        surname: "Keller",
        streetAddress: "Bahnhofstrasse 10",
        postalCode: "8001",
        city: "Zürich",
        country: "Switzerland",
        vatId: "CHE105839201",
      },
      shippingDetails: {
        company: "Globex AG",
        firstname: "Sophie",
        surname: "Keller",
        streetAddress: "Bahnhofstrasse 10",
        postalCode: "8001",
        city: "Zürich",
        country: "Switzerland",
      },
      paymentDetails: {
        paymentMethod: "bank_transfer",
        currency: "EUR",
        lineItems: [
          {
            description: "Dell XPS 15 Laptop",
            quantity: 1,
            unitPriceIncludingVat: 1999.0,
            discount: 5,
            vatRate: 19,
            totalIncludingVat: 1899.05,
          },
          {
            description: "Dell Docking Station",
            quantity: 2,
            unitPriceIncludingVat: 249.0,
            discount: 0,
            vatRate: 19,
            totalIncludingVat: 498.0,
          },
        ],
        bankTransfer: {
          bank: "Deutsche Bank",
          iban: "DE75512108001245126199",
          bic: "DEUTDEFFXXX",
        },
      },
      invoiceDetails: {
        invoiceStatus: "paid",
        invoiceNumber: "INV-2025-001",
        invoiceDate: "2025-09-21",
        invoiceDueDays: 30,
        clientNumber: "C-45891",
        orderNumber: "ORD-88421",
      },
    },
  },
  pdfFormat: "portrait" as const,
};

const renderResult = await renderPdfTemplate(invoiceData);
const pdfBuffer = await exportPdf({
  template: invoiceData.template,
  pdfFormat: invoiceData.pdfFormat,
  renderResult,
});
```

### Letter Generation

```typescript
const letterData = {
  template: {
    contentFileName: "letter" as const,
    contentVariables: {
      documentDetails: {
        logoUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUh...",
        contact: ["billing@acme-corp.com", "+49 30 1234567"],
        qrCode: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...",
      },
      senderDetails: {
        company: "Acme Corporation GmbH",
        firstname: "Hans",
        surname: "Müller",
        streetAddress: "Friedrichstrasse 123",
        postalCode: "10117",
        city: "Berlin",
        country: "Germany",
        vatId: "DE276543210",
      },
      recipientDetails: {
        company: "Musterfirma AG",
        firstname: "Vijay",
        surname: "Ambaliya",
        streetAddress: "42A India, Gujarat",
        postalCode: "10115",
        city: "Berlin",
        country: "Germany",
        vatId: "DE276543211",
      },
      letterDetails: {
        letterType: "Dokumententyp",
        letterNumber: "DOC-1",
        letterVariables: [
          { label: "DocumentDetails1", value: "Detail 1 Value" },
          { label: "DocumentDetails2", value: "Detail 2 Value" },
          { label: "DocumentDetails3", value: "Detail 3 Value" },
          { label: "DocumentDetails4", value: "Detail 4 Value" },
        ],
        contextHead: "This is content heading",
        contextBody: "This is content body",
      },
    },
  },
  pdfFormat: "portrait" as const,
};

const renderResult = await renderPdfTemplate(letterData);
const pdfBuffer = await exportPdf({
  template: letterData.template,
  pdfFormat: letterData.pdfFormat,
  renderResult,
});
```

### Credit Note Generation

```typescript
const creditNoteData = {
  template: {
    contentFileName: "creditNote" as const,
    contentVariables: {
      documentDetails: {
        logoUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...",
        contact: ["billing@acme-corp.com", "+49 30 1234567"],
        qrCode: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...",
      },
      sellerDetails: {
        company: "Acme Corporation GmbH",
        firstname: "Hans",
        surname: "Müller",
        streetAddress: "Friedrichstrasse 123",
        postalCode: "10117",
        city: "Berlin",
        country: "Germany",
        vatId: "DE276543210",
      },
      buyerDetails: {
        company: "Globex AG",
        firstname: "Sophie",
        surname: "Keller",
        streetAddress: "Bahnhofstrasse 10",
        postalCode: "8001",
        city: "Zürich",
        country: "Switzerland",
        vatId: "CHE105839201",
      },
      paymentDetails: {
        currency: "EUR",
        lineItems: [
          {
            description: "Dell XPS 15 Laptop",
            quantity: 1,
            unitPriceIncludingVat: 1999.0,
            discount: 5,
            vatRate: 19,
            totalIncludingVat: 1899.05,
          },
        ],
      },
      invoiceDetails: {
        invoiceNumber: "INV-2025-001",
        invoiceDate: "2025-08-30",
        invoiceDueDays: 30,
        clientNumber: "CLI-20456",
        orderNumber: "ORD-88991",
      },
      creditNoteDetails: {
        creditNoteStatus: "pending",
        creditNoteNumber: "CN-2025-001",
      },
    },
  },
  pdfFormat: "portrait" as const,
};

const renderResult = await renderPdfTemplate(creditNoteData);
const pdfBuffer = await exportPdf({
  template: creditNoteData.template,
  pdfFormat: creditNoteData.pdfFormat,
  renderResult,
});
```

### Payment Reminder Generation

```typescript
const paymentReminderData = {
  template: {
    contentFileName: "paymentReminder" as const,
    contentVariables: {
      documentDetails: {
        logoUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...",
        contact: ["billing@acme-corp.com", "+49 30 1234567"],
        qrCode: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...",
      },
      sellerDetails: {
        company: "Acme Corporation GmbH",
        firstname: "Hans",
        surname: "Müller",
        streetAddress: "Friedrichstrasse 123",
        postalCode: "10117",
        city: "Berlin",
        country: "Germany",
        vatId: "DE276543210",
      },
      buyerDetails: {
        company: "Globex AG",
        firstname: "Sophie",
        surname: "Keller",
        streetAddress: "Bahnhofstrasse 10",
        postalCode: "8001",
        city: "Zürich",
        country: "Switzerland",
        vatId: "CHE105839201",
      },
      invoiceDetails: {
        invoiceStatus: "pending",
        invoiceNumber: "INV-2025-001",
        invoiceDate: "2025-09-21",
        invoiceTotal: 367.89,
        invoiceDueDays: 30,
        clientNumber: "C-45891",
        orderNumber: "ORD-88421",
      },
      paymentDetails: {
        currency: "EUR",
        bankTransfer: {
          bank: "Deutsche Bank",
          iban: "DE75512108001245126199",
          bic: "DEUTDEFFXXX",
        },
      },
      paymentReminderDetails: {
        paymentReminderStatus: "pending",
        paymentReminderNumber: "MAHN-2025-001",
        paymentReminderDate: "2025-01-15",
        paymentReminderTotal: 50.0,
        paymentReminderDueDays: 20,
        paymentReminderQrCode:
          "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...",
        addPaymentReminderCost: true,
      },
    },
  },
  pdfFormat: "portrait" as const,
};

const renderResult = await renderPdfTemplate(paymentReminderData);
const pdfBuffer = await exportPdf({
  template: paymentReminderData.template,
  pdfFormat: paymentReminderData.pdfFormat,
  renderResult,
});
```

### PDF Merging

```typescript
import { mergePdf } from "@repo/pdfs";

const mergedPdf = await mergePdf({
  inputFilePaths: ["invoice1.pdf", "invoice2.pdf"],
  outputFilePath: "merged.pdf",
  outputType: "buffer",
  originalFilenameAnnotations: ["Invoice 1", "Invoice 2"],
  annotationStyle: {
    x: 70,
    y: 750,
    fontSize: 10,
    color: "#666666",
  },
});
```

## Configuration

### PDF Generation Settings

```typescript
// Default configuration in configs/pdf.ts
const pdfConfig = {
  // Browser Management
  MAX_BROWSER_AGE_MS: 60 * 60 * 1000, // 1 hour browser lifetime
  MAX_BROWSER_USAGE: 1000, // Recycle after 1000 PDFs
  MAX_PAGE_POOL_SIZE: 100, // Maximum pooled pages

  // PDF Settings
  FORMAT: "A4",
  ORIENTATION: {
    PORTRAIT: "portrait",
    LANDSCAPE: "landscape",
  },
  PDF_OPTIONS: {
    printBackground: true,
    preferCSSPageSize: true,
    displayHeaderFooter: true,
  },

  // Cache Configuration
  CACHE: {
    MAX_SIZE: 100, // LRU cache size
    TTL_MS: 8 * 60 * 60 * 1000, // 8 hour TTL
  },

  TIMEZONE: "Europe/Zurich",

  // CSS Variables for styling
  cssVariables: {
    "--font-family": "Inter",
    "--font-size-16": "16px",
    "--color-primary": "#ea4343",
    "--text-primary": "#707070",
    // ... more variables
  },
};
```

## Type Definitions

### Core Interfaces

```typescript
interface TemplateParams {
  contentFileName: "invoice" | "creditNote" | "paymentReminder" | "letter";
  contentVariables:
    | InvoiceContentVariables
    | CreditNoteContentVariables
    | PaymentReminderContentVariables
    | LetterContentVariables;
}

interface RenderPdfResult {
  htmlContent: string;
  footer: string;
  header?: string;
  headerLogo: string;
  footerWithoutFirstPageComponents?: string;
}

interface MergePdfProcessorParams {
  inputFilePaths: string[] | string;
  outputFilePath: string;
  outputType?: "base64" | "file" | "buffer";
  originalFilenameAnnotations?: string[];
  annotationStyle?: FilenameAnnotationStyle;
}
```

### Document Content Variables

#### Invoice Content Variables

```typescript
interface InvoiceContentVariables {
  documentDetails: {
    logoUrl: string; // Base64 encoded image
    contact?: string | string[];
    qrCode?: string; // Base64 encoded QR code
  };
  sellerDetails: {
    company?: string;
    firstname?: string;
    surname?: string;
    streetAddress: string;
    postalCode: string;
    city: string;
    country?: string;
    vatId?: string;
  };
  buyerDetails: {
    company?: string;
    firstname?: string;
    surname?: string;
    streetAddress: string;
    postalCode: string;
    city: string;
    country?: string;
    vatId?: string;
  };
  shippingDetails?: {
    company?: string;
    firstname?: string;
    surname?: string;
    streetAddress: string;
    postalCode: string;
    city: string;
    country?: string;
  };
  paymentDetails: {
    paymentProcessor?: "mollie" | "inhouse";
    paymentMethod?: "bank_transfer" | "credit_card" | "direct_debit";
    currency?: string;
    lineItems?: Array<{
      description: string;
      quantity: number;
      unitPriceIncludingVat: number;
      discount: number;
      vatRate: number;
      totalIncludingVat: number;
    }>;
    bankTransfer?: {
      bank: string;
      iban: string;
      bic: string;
    };
  };
  invoiceDetails: {
    invoiceStatus?: "pending" | "cancelled" | "paid" | "overdue" | "escalated";
    invoiceNumber: string;
    invoiceDate: string;
    invoiceTotal?: number;
    invoiceDueDays: number;
    clientNumber?: string;
    orderNumber?: string;
  };
}
```

#### Letter Content Variables

```typescript
interface LetterContentVariables {
  documentDetails: {
    logoUrl: string; // Base64 encoded image
    contact?: string | string[];
    qrCode?: string; // Base64 encoded QR code
  };
  senderDetails: {
    company?: string;
    firstname?: string;
    surname?: string;
    streetAddress: string;
    postalCode: string;
    city: string;
    country?: string;
    vatId?: string;
  };
  recipientDetails: {
    company?: string;
    firstname?: string;
    surname?: string;
    streetAddress: string;
    postalCode: string;
    city: string;
    country?: string;
    vatId?: string;
  };
  letterDetails: {
    letterType: string;
    letterNumber: string;
    letterVariables: Array<{
      label: string;
      value: string;
    }>;
    contextHead: string;
    contextBody: string;
  };
}
```

#### Credit Note Content Variables

```typescript
interface CreditNoteContentVariables {
  documentDetails: {
    logoUrl: string; // Base64 encoded image
    contact?: string | string[];
    qrCode?: string; // Base64 encoded QR code
  };
  sellerDetails: {
    company?: string;
    firstname?: string;
    surname?: string;
    streetAddress: string;
    postalCode: string;
    city: string;
    country?: string;
    vatId?: string;
  };
  buyerDetails: {
    company?: string;
    firstname?: string;
    surname?: string;
    streetAddress: string;
    postalCode: string;
    city: string;
    country?: string;
    vatId?: string;
  };
  shippingDetails?: {
    company?: string;
    firstname?: string;
    surname?: string;
    streetAddress: string;
    postalCode: string;
    city: string;
    country?: string;
  };
  paymentDetails: {
    paymentProcessor?: "mollie" | "inhouse";
    paymentMethod?: "bank_transfer" | "credit_card" | "direct_debit";
    currency?: string;
    lineItems?: Array<{
      description: string;
      quantity: number;
      unitPriceIncludingVat: number;
      discount: number;
      vatRate: number;
      totalIncludingVat: number;
    }>;
    bankTransfer?: {
      bank: string;
      iban: string;
      bic: string;
    };
  };
  invoiceDetails: {
    invoiceStatus?: "pending" | "cancelled" | "paid" | "overdue" | "escalated";
    invoiceNumber: string;
    invoiceDate: string;
    invoiceTotal?: number;
    invoiceDueDays: number;
    clientNumber?: string;
    orderNumber?: string;
  };
  creditNoteDetails: {
    creditNoteStatus: "pending" | "credited";
    creditNoteNumber: string;
  };
}
```

#### Payment Reminder Content Variables

```typescript
interface PaymentReminderContentVariables {
  documentDetails: {
    logoUrl: string; // Base64 encoded image
    contact?: string | string[];
    qrCode?: string; // Base64 encoded QR code
  };
  sellerDetails: {
    company?: string;
    firstname?: string;
    surname?: string;
    streetAddress: string;
    postalCode: string;
    city: string;
    country?: string;
    vatId?: string;
  };
  buyerDetails: {
    company?: string;
    firstname?: string;
    surname?: string;
    streetAddress: string;
    postalCode: string;
    city: string;
    country?: string;
    vatId?: string;
  };
  invoiceDetails: {
    invoiceStatus?: "pending" | "cancelled" | "paid" | "overdue" | "escalated";
    invoiceNumber: string;
    invoiceDate: string;
    invoiceTotal?: number;
    invoiceDueDays: number;
    clientNumber?: string;
    orderNumber?: string;
  };
  paymentDetails: {
    paymentProcessor?: "mollie" | "inhouse";
    paymentMethod?: "bank_transfer" | "credit_card" | "direct_debit";
    currency?: string;
    lineItems?: Array<{
      description: string;
      quantity: number;
      unitPriceIncludingVat: number;
      discount: number;
      vatRate: number;
      totalIncludingVat: number;
    }>;
    bankTransfer?: {
      bank: string;
      iban: string;
      bic: string;
    };
  };
  paymentReminderDetails: {
    paymentReminderStatus: "pending" | "settled" | "waived";
    paymentReminderNumber: string;
    paymentReminderDate: string;
    paymentReminderTotal?: number;
    paymentReminderDueDays: number;
    paymentReminderQrCode?: string; // Base64 encoded QR code
    addPaymentReminderCost: boolean;
  };
}
```

## Security Features

### Request Interception

- Blocks external HTTP/HTTPS requests during PDF generation
- Allows data URLs and inline resources
- Prevents external resource loading for security

### Path Traversal Prevention

- Validates template file names using Zod schemas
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
- Version-based cache invalidation using SHA-256
- In-flight deduplication for concurrent requests

### Concurrent Handling

- Supports multiple simultaneous PDF generations
- Efficient resource sharing
- Automatic load balancing

## Testing

```bash
# Run all tests
bun test

# Run specific test suites
bun test __tests__/exportPdf.test.ts
bun test __tests__/renderPdfTemplate.test.ts

# Run test scripts
bun run __tests__/scripts/exportInvoice.ts
bun run __tests__/scripts/exportCreditNote.ts
bun run __tests__/scripts/exportPaymentReminder.ts
bun run __tests__/scripts/exportLetter.ts
```

### Test Coverage

- **Browser Lifecycle Tests**: Browser pooling, page management, recycling
- **PDF Generation Tests**: Core PDF creation, formats, options
- **Template Rendering Tests**: Template compilation, caching, variables
- **Security Tests**: Path traversal prevention, XSS protection, request
  interception
- **Cache Management Tests**: LRU eviction, TTL expiration, concurrent access
- **Multi-page Tests**: Page combination, header/footer handling

## Dependencies

- **playwright-chromium** - Browser automation for PDF generation
- **nunjucks** - Template engine for HTML rendering
- **pdf-lib** - PDF manipulation and merging
- **libsodium-wrappers** - Cryptographic hashing for cache keys
- **@repo/zod-utils** - Shared Zod validation utilities

## Error Handling

```typescript
try {
  const renderResult = await renderPdfTemplate(templateData);
  const pdfBuffer = await exportPdf({
    template: templateData.template,
    pdfFormat: "portrait",
    renderResult,
  });
} catch (error) {
  if (error.message.includes("Failed to generate PDF")) {
    // Handle PDF generation errors
  } else if (error.message.includes("PDF template rendering failed")) {
    // Handle template rendering errors
  } else if (error.message.includes("Validation failed for")) {
    // Handle Zod schema validation errors
  } else if (error.message.includes("External resources are not allowed")) {
    // Handle security policy violations (request interception)
  } else if (error.message.includes("Invalid template contentFileName")) {
    // Handle template path traversal prevention
  } else if (
    error.message.includes("contentFileName is required") ||
    error.message.includes("contentVariables is required")
  ) {
    // Handle missing required parameters
  } else {
    // Handle other errors
  }
}
```

## Contributing

When adding new templates or features:

1. Add new templates in `src/templates/contents/`
2. Update schemas in `src/schemas/` with Zod validation
3. Add processor logic in `src/processors/`
4. Create test scripts in `__tests__/scripts/`
5. Add comprehensive tests in `__tests__/`
6. Update configuration if needed in `src/configs/pdf.ts`
7. Update main exports in `src/index.ts` if adding new public APIs

## Performance Considerations

- **Memory Management**: Browser instances are automatically recycled
- **Cache Efficiency**: LRU cache with TTL prevents memory leaks
- **Resource Cleanup**: Automatic cleanup of pages and browser resources
- **Concurrent Limits**: Configurable limits prevent resource exhaustion
- **Template Optimization**: Compiled templates are cached for reuse

The package is designed for high-performance PDF generation in production
environments with automatic resource management and intelligent caching.
