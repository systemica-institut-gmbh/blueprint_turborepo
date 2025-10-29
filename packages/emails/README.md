# @repo/emails

Enterprise-grade email sending package for the Blueprint Turborepo application.
Built on Nodemailer with comprehensive SMTP support, template-based email
generation, security features, and advanced configuration management.

## 📋 Table of Contents

- [Overview](#overview)
- [Installation](#-installation)
- [Quick Start](#-quick-start)
- [Architecture](#-architecture)
- [API Reference](#-api-reference)
- [Configuration](#-configuration)
- [Advanced Usage](#-advanced-usage)
- [Testing](#-testing)
- [Performance](#-performance)
- [Dependencies](#-dependencies)

## Overview

This package provides enterprise-grade email functionality with:

- **SMTP Client**: Full-featured SMTP client with TLS/SSL support and connection
  pooling
- **Template System**: HTML email templates with custom branding and
  component-based architecture
- **Security Features**: Comprehensive SSRF protection, attachment security
  validation, and content-type filtering
- **Performance**: LRU template caching, connection pooling, and rate limiting
- **Testing**: Comprehensive test coverage with Bun's native test runner

## 🚀 Installation

```bash
# Install dependencies
bun install
```

### Required environment variables

Set these in your environment (e.g., .env, container secrets, or runtime env):

- SMTP configuration
  - `SMTP_HOST` (string)
  - `SMTP_PORT` (number, default 465)
  - `SMTP_USER` (string)
  - `SMTP_PASSWORD` (string)
- Sender defaults
  - `EMAIL_FROM` (string, defaults to `SMTP_USER`)
  - `EMAIL_ALIAS` (string, optional)
- Transporter options
  - `EMAIL_SECURE` (boolean, default true)
  - `EMAIL_REQUIRE_TLS` (boolean, default true)
  - `EMAIL_REJECT_UNAUTHORIZED` (boolean, default true)
  - `EMAIL_MESSAGE_ID_DOMAIN` (string, optional)
  - `EMAIL_DEBUG` (boolean, default false)
  - `EMAIL_CONNECTION_TIMEOUT` (ms, default 10000)
  - `EMAIL_GREETING_TIMEOUT` (ms, default 10000)
  - `EMAIL_SOCKET_TIMEOUT` (ms, default 30000)
  - `EMAIL_DNS_TIMEOUT` (ms, default 10000)
  - `EMAIL_POOL` (boolean)
  - `EMAIL_MAX_CONNECTIONS` (number)
  - `EMAIL_MAX_MESSAGES` (number)
  - `EMAIL_RATE_DELTA` (number)
  - `EMAIL_RATE_LIMIT` (number)
  - `EMAIL_TLS_MIN_VERSION` ("TLSv1.2" | "TLSv1.3")
  - `EMAIL_SERVER_NAME` (string)
- Template engine and caching
  - `EMAIL_TEMPLATE_DIR` (string, override template folder path)
  - `EMAIL_MAX_TOTAL_ATTACHMENTS_BYTES` (bytes, default 20MB)
  - `EMAIL_MAX_TOTAL_RECIPIENTS` (default 100)
  - `EMAIL_MAX_TEMPLATE_SIZE` (bytes, default 1MB)
  - `EMAIL_TEMPLATE_CACHE_MAX_SIZE` (default 100)
  - `EMAIL_TEMPLATE_CACHE_TTL` (ms, default 8h)
  - `HTML_TO_TEXT_WORDWRAP` (number, default 130)

## 🚀 Quick Start

### Basic Email Sending

```typescript
import { sendEmail, verifyTransporter, createTransport } from "@repo/emails";

// Option A: one-line service that reuses a singleton transporter from env
const messageId = await sendEmail({
  to: "recipient@example.com",
  subject: "Hello",
  text: "Hello world",
  html: "<b>Hello world</b>",
});

console.log("Message sent:", messageId);

// Option B: custom transporter (e.g. different account) using processors
const transporter = createTransport({
  smtp: {
    host: "smtp.gmail.com",
    port: 465,
    user: "your-email@gmail.com",
    password: "your-app-password",
  },
  transporterOptions: {
    debug: true,
  },
  sender: {
    from: "your-email@gmail.com",
    alias: "Your Name",
  },
});
await verifyTransporter(transporter);
// send via low-level processor if you need the custom transporter
// await sendEmailProcessor(transporter, { ...params })
```

### Template-Based Email

```typescript
import { renderEmailTemplateProcessor, sendEmail } from "@repo/emails";

// Render email template
const { html, text } = await renderEmailTemplateProcessor("letter", {
  salutation: {
    firstname: "John",
    surname: "Doe",
  },
  body: {
    letterContent:
      "Thank you for your interest in our services. We are pleased to inform you that your application has been approved. Please find the attached documents for your review.",
  },
  signoff: {
    company: "Acme Corp",
  },
  footer: {
    company: "Acme Corp",
    streetAddress: "123 Main St",
    postalCode: "12345",
    city: "New York",
    email: "contact@acme.com",
    website: "acme.com",
  },
});

// Send templated email
await sendEmail({
  to: "john@example.com",
  subject: "Welcome to our service!",
  html,
  text,
});
```

## 🏗️ Architecture

### Directory Structure

```
src/
├── index.ts                    # Main package entry point - exports public API
├── configs/                    # Configuration management
│   └── email.ts               # Email configuration settings and defaults
├── processors/                 # Core email processing logic
│   ├── createTransporter.ts   # SMTP transport creation and configuration
│   ├── sendEmail.ts           # Email sending processor (internal)
│   └── renderEmailTemplate.ts # Template rendering and caching
├── services/
│   └── sendEmail.ts           # Public service: env-configured singleton transporter + send
├── schemas/                    # Zod validation schemas
│   ├── email.ts               # Email sending and transport schemas
│   └── templateParameters.ts  # Template parameter validation
└── templates/                 # Handlebars HTML templates
    ├── base.html              # Base template structure
    ├── components/            # Reusable template components
    │   ├── logo.html          # Logo section
    │   ├── footer.html        # Company footer information
    │   ├── salutation.html    # Personalized greeting
    │   └── signoff.html       # Email closing/signature
    ├── contents/              # Email content templates
    │   └── letter.html        # Content template
    └── archive/               # Archived email templates
```

### Core Components

#### 1. Transport Layer (`createTransporter.ts`)

- **SMTP Configuration**: Handles SMTP server setup with TLS/SSL support
- **Connection Management**: Manages SMTP connections efficiently

#### 2. Email Sending

- **Security Features**: SSRF protection, attachment validation, header
  sanitization
- **Attachment Handling**: Secure download with content-type filtering and size
  limits
- **MIME Compliance**: Full MIME structure with ICS calendar support
  - Use `sendEmail(params)` for env-driven singleton transport
  - Use `sendEmailProcessor(transporter, params)` if you provide your own
    transporter

#### 3. Template Engine (`renderEmailTemplate.ts`)

- **Template Caching**: High-performance template caching
- **Component System**: Reusable header/footer/closing components
- **CSS Variables**: Dynamic styling with security validation
- **HTML Escaping**: XSS protection with safe/unsafe rendering modes

### Data Flow

1. **Configuration**: Load SMTP settings and template options from env
   (overridable at runtime)
2. **Transport Creation**: Create and configure Nodemailer transporter
   (singleton by service)
3. **Template Rendering**: Render HTML templates with data
4. **Email Composition**: Build email message with attachments and headers
5. **Security Validation**: Validate attachments, sanitize headers, check SSRF
6. **Email Sending**: Send via SMTP with error handling

## 📚 API Reference

### Core Exports

The package exports the following core functions from `src/index.ts`:

```typescript
// Main exports
export {
  createTransport,
  verifyTransporter,
} from "./processors/createTransporter";
export { sendEmailProcessor } from "./processors/sendEmail";
export { renderEmailTemplateProcessor } from "./processors/renderEmailTemplate";
export { sendEmail } from "./services/sendEmail";
```

### Transport Management

#### `createTransport(config)`

Creates a configured SMTP transporter with validation and security features.

```typescript
import { createTransport } from "@repo/emails";

const transporter = createTransport({
  smtp: {
    host: "smtp.gmail.com",
    port: 465,
    user: "your-email@gmail.com",
    password: "your-app-password",
  },
  transporterOptions: {
    debug: true,
  },
  sender: {
    from: "your-email@gmail.com",
    alias: "Your Name",
  },
});
```

**Parameters:**

- `smtp`: SMTP server configuration (host, port, user, password)
- `transporterOptions`: Nodemailer transport options (secure, requireTLS, debug)
- `sender`: Default sender configuration (from, alias)

#### `verifyTransporter(transporter)`

Verifies SMTP connection health and configuration.

```typescript
import { verifyTransporter } from "@repo/emails";

// Verify with specific transporter
await verifyTransporter(transporter);
```

### Email Sending

#### `sendEmail(params)`

High-level service that sends emails using an env-configured, cached transporter
(singleton-friendly).

```typescript
import { sendEmail } from "@repo/emails";

const messageId = await sendEmail({
  to: "recipient@example.com",
  subject: "Hello World",
  text: "Plain text content",
  html: "<h1>HTML content</h1>",
  attachments: [
    {
      filename: "document.pdf",
      path: "https://example.com/document.pdf",
      contentType: "application/pdf",
    },
  ],
  headers: {
    "X-Priority": "1",
    "X-Campaign-ID": "welcome-2025",
  },
});
```

#### `sendEmailProcessor(transporter, params)`

Low-level function if you need to supply your own transporter instance.

```typescript
import { sendEmailProcessor, createTransport } from "@repo/emails";

const transporter = createTransport({
  /* custom */
});
const messageId = await sendEmailProcessor(transporter, params);
```

**Parameters:**

- `transporter`: Configured Nodemailer transporter
- `params`: Email parameters (to, subject, html, text, attachments, headers)

### Template Rendering

#### `renderEmailTemplateProcessor(contentFileName, template, options?)`

Renders HTML email templates with caching and security features.

```typescript
import { renderEmailTemplateProcessor } from "@repo/emails";

const { html, text } = await renderEmailTemplateProcessor(
  "letter",
  {
    logo: {
      logo: {
        url: "https://example.com/logo.png",
        alt: "Company Logo",
      },
    },
    salutation: {
      firstname: "John",
      surname: "Doe",
    },
    body: {
      letterContent:
        "We are pleased to inform you that your application has been approved. Please find the attached documents for your review. If you have any questions, please don't hesitate to contact us.",
    },
    signoff: {
      company: "Acme Corp",
    },
    footer: {
      company: "Acme Corp",
      streetAddress: "123 Main St",
      postalCode: "12345",
      city: "New York",
      email: "contact@acme.com",
      website: "acme.com",
    },
  },
  {
    messageIdSeed: "unique-seed",
    messageIdDomain: "example.com",
    disableTemplateCache: false,
  },
);
```

**Parameters:**

- `contentFileName`: Template file name (e.g., "letter", "welcomeUser")
- `template`: Template data object with logo, salutation, body, signoff, footer
- `options`: Rendering options (caching, message ID generation)

### Type Definitions

#### Email Parameters

```typescript
interface SendEmailParams {
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  subject: string;
  text?: string;
  html?: string;
  attachments?: Attachment[];
  headers?: Record<string, string>;
  ics?: string | Buffer;
}
```

#### Template Parameters

```typescript
interface EmailTemplate {
  logo?: {
    logo?: {
      url?: string;
      alt?: string;
      width?: number;
      height?: number;
    };
    colors?: {
      primary?: string;
      secondary?: string;
      background?: string;
      text?: string;
    };
    css?: Record<string, string>;
  };
  salutation: {
    firstname: string;
    surname: string;
  };
  body: Record<string, any> | string;
  signoff: {
    company?: string;
    firstname?: string;
    surname?: string;
  };
  footer: {
    company?: string;
    firstname?: string;
    surname?: string;
    streetAddress: string;
    postalCode: string;
    city: string;
    vatId?: string;
    phone?: string;
    email?: string;
    website?: string;
  };
}
```

#### Attachment Configuration

```typescript
interface Attachment {
  filename: string;
  path?: string;
  content?: string | Buffer;
  contentType: string;
  contentDisposition?: "attachment" | "inline";
  cid?: string;
  sizeBytes?: number;
}
```

## ⚙️ Configuration

The email package can be fully configured via environment variables (see above)
or by calling `createTransport` directly. You can also update runtime
configuration via:

```typescript
import { updateConfig } from "@repo/emails";

updateConfig({
  templateFolderPath: "/abs/path/to/templates",
});
```

### Custom template folder

- Preferred: set `EMAIL_TEMPLATE_DIR` to an absolute path or a path relative to
  the emails package root; the renderer will read templates from there.
- Alternatively, call `updateConfig({ templateFolderPath: "/path" })`.

## 🔧 Advanced Usage

### ICS Calendar Invites

ICS content is supported via the `ics` field and will be included both as an
inline alternative and as an attachment:

```typescript
import { createTransport, sendEmailProcessor } from "@repo/emails";

const transporter = createTransport({
  smtp: {
    host: "smtp.gmail.com",
    port: 587,
    user: "your-email@gmail.com",
    password: "your-app-password",
  },
});

await sendEmailProcessor(transporter, {
  to: "recipient@example.com",
  subject: "Meeting invite",
  html: "<p>Please join</p>",
  ics: Buffer.from("BEGIN:VCALENDAR...END:VCALENDAR", "utf-8"),
});
```

### Inline Assets (deterministic CIDs)

The renderer detects `src="cid:filename.ext"` references in your HTML and
generates deterministic Content-IDs based on a `messageIdSeed` and domain. It
also returns an `inline` list so you can map your attachments correctly:

```typescript
import {
  renderEmailTemplateProcessor,
  createTransport,
  sendEmailProcessor,
} from "@repo/emails";

const { html, text, inline } = await renderEmailTemplateProcessor(
  "letter",
  {
    salutation: {
      firstname: "John",
      surname: "Doe",
    },
    body: {
      letterContent: "Please find the attached document.",
    },
    signoff: {
      company: "Acme Corp",
    },
    footer: {
      company: "Acme Corp",
      streetAddress: "123 Main St",
      postalCode: "12345",
      city: "New York",
    },
  },
  {
    messageIdSeed: "my-seed",
    messageIdDomain: "example.com",
  },
);

// Map returned inline content IDs to attachments by filename
const attachments = inline.map((i) => ({
  filename: i.filename,
  cid: i.contentId, // critical for inline images
  contentType: i.contentType, // best-effort guess
  // content/path must be provided by you if needed
}));

const transporter = createTransport({
  smtp: {
    host: "smtp.gmail.com",
    port: 465,
    user: "your-email@gmail.com",
    password: "your-app-password",
  },
});

await sendEmailProcessor(transporter, {
  to: "user@example.com",
  subject: "Hello",
  html,
  text,
  attachments,
});
```

Notes:

- The content ID token is deterministic per filename and seed/domain, making
  previews repeatable.

### Testing

#### Running Tests

```bash
# Install dependencies
bun install

# Run all tests
bun test

# Run specific test files
bun test __tests__/sendEmail.test.ts
bun test __tests__/createTransporter.test.ts
bun test __tests__/renderEmailTemplate.test.ts

# Run test scripts
bun run __tests__/scripts/sendEmail.ts
```

#### Test Structure

The test suite provides comprehensive coverage across all components:

- **Unit Tests**: Individual processor and service function testing
- **Integration Tests**: Full email sending workflow with real SMTP connections
- **Schema Tests**: Request payload validation and type safety
- **Security Tests**: SSRF protection and input validation
- **Template Tests**: Template rendering and caching behavior
- **Error Handling**: Retry logic and failure scenarios

#### Test Files

```
__tests__/
├── createTransporter.test.ts    # Transport creation and configuration tests
├── renderEmailTemplate.test.ts  # Template rendering and caching tests
├── sendEmail.test.ts           # Email sending workflow tests
└── scripts/
    └── sendEmail.ts            # Standalone email sending script
```

#### Test Configuration

The test suite uses Bun's native test runner with the following features:

- **Real SMTP Testing**: Uses Nodemailer test accounts for actual email sending
- **Schema Validation**: Tests all Zod schemas with valid and invalid inputs
- **Security Testing**: Validates SSRF protection and input sanitization
- **Template Testing**: Tests template rendering with various data structures
- **Error Scenarios**: Tests error handling and retry logic

#### Test Examples

**Email Sending Test:**

```typescript
import { describe, test, expect, beforeEach } from "bun:test";
import { createTransport, sendEmailProcessor } from "@repo/emails";

describe("Email Sending", () => {
  test("should send email successfully", async () => {
    const transporter = createTransport({
      smtp: {
        host: "smtp.ethereal.email",
        port: 587,
        user: "test@ethereal.email",
        password: "test-password",
      },
    });

    const messageId = await sendEmailProcessor(transporter, {
      to: "recipient@example.com",
      subject: "Test Email",
      text: "This is a test email",
    });

    expect(messageId).toBeDefined();
  });
});
```

**Template Rendering Test:**

```typescript
import { renderEmailTemplateProcessor } from "@repo/emails";

test("should render template with data", async () => {
  const { html, text } = await renderEmailTemplateProcessor("letter", {
    salutation: {
      firstname: "John",
      surname: "Doe",
    },
    body: {
      letterContent:
        "Thank you for your interest in our services. We are pleased to inform you that your application has been approved.",
    },
    signoff: {
      company: "Acme Corp",
    },
    footer: {
      company: "Acme Corp",
      streetAddress: "123 Main St",
      postalCode: "12345",
      city: "New York",
    },
  });

  expect(html).toContain("John Doe");
  expect(html).toContain("Thank you for your interest");
  expect(text).toContain("John Doe");
});
```

## ⚡ Performance

### Template Caching

- **Template Caching**: High-performance template caching for improved
  performance
- **Memory Management**: Efficient memory usage for template storage

### Connection Management

- **Connection Pooling**: Reuses SMTP connections for efficiency
- **Resource Optimization**: Efficient memory and CPU usage

## 📦 Dependencies

### Core Dependencies

- **nodemailer**: SMTP email sending with transport pooling
- **handlebars**: Template engine for HTML rendering
- **html-to-text**: HTML to plain text conversion
- **zod**: Schema validation and type safety

### Development Dependencies

- **@types/nodemailer**: TypeScript definitions for Nodemailer
- **@types/html-to-text**: TypeScript definitions for html-to-text
- **bun-types**: Bun runtime type definitions

### Workspace Dependencies

- **@repo/shared**: Shared utilities and types
- **@repo/validation**: Zod validation schemas and utilities
