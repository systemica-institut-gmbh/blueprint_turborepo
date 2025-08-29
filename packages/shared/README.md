# @repo/shared

Shared utilities and cross-cutting concerns package for the Blueprint Turborepo application. This package provides common functionality, configurations, processors, and utilities used across all other packages and applications.

## Purpose

This package serves as the foundation layer providing:

- Cross-cutting utilities and helper functions
- Shared configurations for external services
- Common processors for email, PDF, QR codes, and integrations
- Template systems for emails and PDFs
- Middleware and plugins for common functionality
- Type definitions and interfaces
- Environment configuration management

## Structure

```
src/
├── configs/          # Service configurations
│   ├── bullMQ/          # Queue and worker management
│   ├── email/           # Email service configuration
│   ├── ip/              # IP management configuration
│   ├── mongodb/         # MongoDB connection setup
│   ├── pdf/             # PDF generation configuration
│   └── redis/           # Redis/Dragonfly configuration
├── constants/        # Application constants
│   ├── roles/           # User role constants
│   └── worker/          # Worker and queue naming
├── enums/            # TypeScript enums
│   └── roles/           # Role enumeration
├── fonts/            # Font assets for PDF generation
├── hono/             # Hono framework utilities
│   └── app.ts           # Base Hono app configuration
├── interfaces/       # TypeScript type definitions
│   ├── email/           # Email-related interfaces
│   ├── http/            # HTTP response and session types
│   ├── pdf/             # PDF generation interfaces
│   ├── qrcode/          # QR code interfaces
│   └── retention/       # Data retention interfaces
├── middlewares/      # Common middleware functions
│   └── rateLimiter/     # Rate limiting middleware
├── plugins/          # Mongoose and other plugins
│   └── retention/       # Data retention plugin
├── processors/       # Business logic processors
│   ├── 1p/              # 1Password integration
│   ├── email/           # Email processing and templates
│   ├── pdf/             # PDF generation and processing
│   └── qrcode/          # QR code generation
├── schemas/          # Shared Zod validation schemas
│   └── qrcode/          # QR code validation schemas
├── templates/        # Template assets
│   ├── email/           # HTML email templates
│   └── pdf/             # PDF templates and assets
└── utils/            # Utility functions
    ├── bytes/           # Byte manipulation utilities
    ├── env/             # Environment configuration
    ├── json/            # JSON processing utilities
    ├── security/        # Security utilities
    └── worker/          # Worker management utilities
```

## Key Features

### Configuration Management

- **Environment Loading**: Flexible environment configuration loading
- **Service Setup**: Pre-configured connections for MongoDB, Redis, email, etc.
- **Queue Management**: BullMQ queue and worker configuration

### Processing Capabilities

- **Email System**: Complete email template rendering and sending
- **PDF Generation**: HTML-to-PDF conversion with templates
- **QR Code Generation**: Basic and EPC QR code creation
- **1Password Integration**: Secure password and item management
- **File Processing**: Integration with file storage systems

### Template Systems

- **Email Templates**: Responsive HTML email templates with components
- **PDF Templates**: Professional PDF document templates
- **Component System**: Reusable template components (headers, footers, etc.)

### Utilities and Helpers

- **Security**: Token generation, ciphers, encryption utilities
- **Environment**: Configuration loading and management
- **Data Processing**: JSON utilities, byte manipulation
- **Worker Management**: Job ID generation and queue utilities

## Basic Usage

### Rate Limiting Middleware

```typescript
import { rateLimiter } from "@repo/shared/middlewares/rateLimiter";

// Apply rate limiting to all routes
app.use("*", rateLimiter);

// Apply rate limiting to specific routes
app.get("/api/*", rateLimiter);

// Rate limiting is configured via environment variables:
// RATE_LIMIT_MINUTE=10 (default: 10 minutes window)
// RATE_LIMIT_MAX_REQ=800 (default: 800 requests per window)
```

## Template System

### Email Templates

Located in `src/templates/email/`:

- **Base Template**: `base.html` - Main email layout
- **Components**: Reusable header, footer, greeting components
- **Content Templates**: Specific email content (welcome, invoice, etc.)

### PDF Templates

Located in `src/templates/pdf/`:

- **Base Template**: `base.html` - Main PDF layout
- **Components**: Headers, footers, styling, logos
- **Content Templates**: Specific document types

## Environment Variables

The package manages numerous environment variables that will be found at `apps/sample/.env.example.<development/staging/production>`

## Dependencies

Core dependencies include:

- `mongoose` - MongoDB object modeling
- `redis` - Redis client for caching/sessions
- `bullmq` - Queue and job processing
- `nodemailer` - Email sending
- `puppeteer` - PDF generation
- `qrcode` - QR code generation
- `@1password/op-js` - 1Password integration
- `hono` - Web framework utilities
- `zod` - Runtime type validation
