# Email Package

A comprehensive email service package for the Blueprint Turborepo project, providing SMTP email sending, template rendering, branding customization, and attachment handling capabilities.

## 📋 Table of Contents

- [Features](#features)
- [Installation](#installation)
- [Configuration](#configuration)
- [API Endpoints](#api-endpoints)
- [Usage Examples](#usage-examples)
- [Template System](#template-system)
- [Branding System](#branding-system)
- [Testing](#testing)
- [Architecture](#architecture)
- [Environment Variables](#environment-variables)

## ✨ Features

- **SMTP Email Sending**: Send emails with full SMTP support and connection pooling
- **Template Rendering**: Dynamic HTML email templates with placeholder replacement and component system
- **Attachment Support**: Handle file attachments with URL preflight checking (HTTP HEAD/GET validation)
- **Branding System**: Per-user customizable email branding stored in MongoDB
- **Redis Caching**: Template file caching for improved performance with configurable TTL
- **Health Checks**: SMTP connectivity monitoring and service health endpoints
- **ICS Calendar Support**: Send calendar invitations as email alternatives
- **Security**: Input sanitization, HTML escaping, and validation with Zod schemas
- **Retry Logic**: Exponential backoff for rate-limited SMTP servers (452 errors)
- **Testing**: Comprehensive test suite with 24+ tests using Vitest

## 🚀 Installation

```bash
# Install dependencies
bun install

# Install coverage dependency (if not already installed)
bun add -d @vitest/coverage-v8

# Add to your project
import { registerEmailRoutes } from "@repo/email";
```

## ⚙️ Configuration

The package uses environment variables for configuration:

```env
# SMTP Configuration (Required)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
EMAIL_SENDER_NAME="Your Company Name"

# SMTP Security & Connection
SMTP_SECURE=false
SMTP_REQUIRE_TLS=true
SMTP_TLS_MIN_VERSION=TLSv1.2
SMTP_REJECT_UNAUTHORIZED=true

# SMTP Pooling & Rate Limiting
SMTP_POOL=true
SMTP_MAX_CONNECTIONS=1
SMTP_MAX_MESSAGES=10
SMTP_RATE_LIMIT=1
SMTP_RATE_DELTA=5000
SMTP_CONNECTION_TIMEOUT=60000
SMTP_GREETING_TIMEOUT=30000
SMTP_SOCKET_TIMEOUT=60000

# Template Configuration
EMAIL_TEMPLATE_FOLDER_PATH=./src/templates
EMAIL_TEMPLATE_CACHE_TTL=3600
EMAIL_TEMPLATE_CACHE_DEBUG=false

# Message Configuration
SMTP_MESSAGE_ID_DOMAIN=yourdomain.com
SMTP_DEBUG=false
SMTP_VERIFY_ON_SEND=true
SMTP_WORDWRAP=120
SMTP_PRESERVE_NEWLINES=false

# Branding Defaults (Optional)
EMAIL_LOGO_SRC=https://example.com/logo.png
EMAIL_LOGO_HREF=https://example.com
EMAIL_LOGO_ALT="Company Logo"
EMAIL_SENDER_FOOTER_NAME="Your Company"
EMAIL_SENDER_STREET_ADDRESS="123 Main St"
EMAIL_SENDER_PLACE="City"
EMAIL_SENDER_POST_CODE="12345"
EMAIL_SENDER_VAT_OR_TAX_ID="VAT123456"
EMAIL_SENDER_TELEPHONE="+1-555-0123"
EMAIL_SENDER_EMAIL_ADDRESS="contact@example.com"
EMAIL_SENDER_WEB_ADDRESS="https://example.com"
EMAIL_SENDER_CLOSING_NAME="Best regards, Your Team"

# Redis Configuration (Optional)
REDIS_URL=redis://localhost:6379
```

## 🔗 API Endpoints

### Health Checks

#### `GET /health`
Basic service health check.

**Response:**
```json
{
  "status": "ok"
}
```

#### `GET /smtp-health`
SMTP connectivity health check using transporter verification.

**Headers:**
- `x-access-token`: Authentication token

**Response:**
```json
{
  "ok": true
}
```

**Error Response:**
```json
{
  "ok": false,
  "error": "Connection failed"
}
```

### Email Sending

#### `POST /send-with-attachments`
Send emails with optional template rendering and attachments. Supports both template-based and raw HTML/text emails.

**Headers:**
- `x-access-token`: Authentication token
- `Content-Type`: application/json

**Template-based Request:**
```json
{
  "to": "recipient@example.com",
  "subject": "Welcome to Our Service",
  "senderName": "Custom Sender Name",
  "template": {
    "contentFileName": "welcomeUser",
    "baseData": {
      "emailSubject": "Welcome!"
    },
    "greetingsData": {
      "recipientGreetingName": "John Doe"
    },
    "contentData": {
      "companyName": "Acme Corp",
      "actionUrl": "https://example.com/activate"
    }
  },
  "attachments": [
    {
      "filename": "welcome-guide.pdf",
      "path": "https://example.com/guide.pdf",
      "contentType": "application/pdf",
      "contentDisposition": "attachment"
    }
  ],
  "ics": "BEGIN:VCALENDAR\nVERSION:2.0...",
  "headers": {
    "X-Campaign": "welcome-series"
  }
}
```

**Response:**
```json
{
  "messageId": "<uuid@domain.com>"
}
```

**Error Response (400):**
```json
{
  "error": "Unreachable attachment URL(s): https://invalid.com/file.pdf (status 404)"
}
```

### Branding Management

#### `GET /branding`
Get current user's email branding configuration.

**Headers:**
- `x-access-token`: Authentication token

**Response:**
```json
{
  "branding": {
    "logoSrc": "https://example.com/logo.png",
    "logoHref": "https://example.com",
    "logoAlt": "Company Logo",
    "senderFooterName": "Acme Corp",
    "senderStreetAddress": "123 Main St",
    "senderPlace": "New York",
    "senderPostCode": "10001",
    "senderVATorTaxID": "VAT123456789",
    "senderTelephone": "+1-555-0123",
    "senderEmailAddress": "contact@acme.com",
    "senderWebAddress": "https://acme.com",
    "senderClosingName": "Best regards, Acme Team"
  }
}
```

#### `PUT /branding`
Create or update user's email branding.

**Headers:**
- `x-access-token`: Authentication token
- `Content-Type`: application/json

**Request Body:**
```json
{
  "logoSrc": "https://example.com/new-logo.png",
  "logoHref": "https://example.com",
  "logoAlt": "New Company Logo",
  "senderFooterName": "Updated Company Name",
  "senderClosingName": "Warm regards, Updated Team"
}
```

**Response:**
```json
{
  "success": true
}
```

#### `DELETE /branding`
Delete user's email branding (reverts to defaults).

**Headers:**
- `x-access-token`: Authentication token

**Response:**
```json
{
  "success": true
}
```

## 💡 Usage Examples

### Basic Email Sending

```typescript
import { sendEmailProcessor } from "@repo/email";

// Send simple email
const messageId = await sendEmailProcessor({
  to: "user@example.com",
  subject: "Welcome!",
  html: "<h1>Welcome to our service!</h1>",
  text: "Welcome to our service!"
});
```

### Template-based Email

```typescript
import { renderEmailTemplateProcessor, sendEmailProcessor } from "@repo/email";

// Render template with branding
const { html, text } = await renderEmailTemplateProcessor({
  contentFileName: "welcomeUser",
  baseData: { emailSubject: "Welcome!" },
  greetingsData: { recipientGreetingName: "John" },
  contentData: { companyName: "Acme Corp" }
}, {
  brandingOverrides: {
    logoSrc: "https://acme.com/logo.png",
    senderClosingName: "Best regards, Acme Team"
  }
});

// Send rendered email
const messageId = await sendEmailProcessor({
  to: "user@example.com",
  subject: "Welcome!",
  html,
  text
});
```

### Email with Attachments and Retry Logic

```typescript
import { sendMailWithAttachments } from "@repo/email/services/sendMailService";

const messageId = await sendMailWithAttachments({
  userId: "user123",
  body: {
    to: "user@example.com",
    subject: "Document with Attachment",
    template: {
      contentFileName: "invoice",
      baseData: { emailSubject: "Your Invoice" },
      greetingsData: { recipientGreetingName: "John" },
      contentData: { invoiceNumber: "INV-001" }
    },
    attachments: [
      {
        filename: "invoice.pdf",
        path: "https://secure.example.com/invoices/001.pdf",
        contentType: "application/pdf"
      }
    ]
  }
});
```

### Register Routes in Hono App

```typescript
import { Hono } from "hono";
import { registerEmailRoutes } from "@repo/email";

const app = new Hono();
registerEmailRoutes(app);

export default app;
```

## 📧 Template System

### Template Structure

Templates follow a component-based architecture:

```
src/templates/
├── base.html                    # Main layout template
├── components/                  # Reusable components
│   ├── header.html             # Logo and header section
│   ├── greeting.html           # Personalized greeting
│   ├── closing.html            # Email closing/signature
│   └── footer.html             # Company footer information
└── contents/                   # Email content templates
    ├── welcomeUser.html        # Welcome email
    ├── forgotPassword.html     # Password reset
    ├── invoice.html            # Invoice notification
    ├── userMessage.html        # User-to-user messages
    └── [29 other templates]    # Various email types
```

### Template Variables and Placeholders

Templates use `{{variable}}` for escaped content and `{{{variable}}}` for unescaped HTML:

**Base Template (`base.html`):**
```html
<!doctype html>
<html>
<head>
  <title>{{emailSubject}}</title>
</head>
<body>
  <table>
    <tr>
      <td>
        {{> logo}}        <!-- Header component -->
        {{{greeting}}}    <!-- Greeting component -->
        {{{content}}}     <!-- Main content -->
        {{{closing}}}     <!-- Closing component -->
        {{> footer}}      <!-- Footer component -->
      </td>
    </tr>
  </table>
</body>
</html>
```

**Content Template Example (`userMessage.html`):**
```html
<h2>{{title}}</h2>
<p>{{message}}</p>
{{#if senderName}}
<p><strong>From:</strong> {{senderName}}</p>
{{/if}}
```

### Template Data Structure

```typescript
interface SmtpTemplate {
  contentFileName: string;        # Template file name (without .html)
  baseData: {
    emailSubject: string;         # Used in <title> and headers
  };
  greetingsData: {
    recipientGreetingName: string; # "Hello, John" personalization
  };
  contentData: {
    [key: string]: any;           # Template-specific variables
  };
}
```

### CSS Variables and Styling

Templates support CSS custom properties that are replaced at render time:

```css
/* Available CSS variables */
--primary-color: #ea4343
--link-color: #2B86FC
--heading-color: #3c3c3c
--text-color: #333
--muted-text-color: #6f7680
--dark-text-color: #0e0e0e
--footer-text-color: #707070
--white-color: #FFFFFF
--background-color: #FFFFFF
--light-background-color: #f4f4f4
```

### Template Caching

Templates are cached at multiple levels for performance:

- **Memory Cache**: In-process Map cache for frequently used templates
- **Redis Cache**: Distributed cache with configurable TTL
- **Cache Keys**: `email:tpl:{absolute-file-path}`
- **Cache Bypass**: Use `{ disableTemplateCache: true }` to bypass caching

**Cache Management:**
```typescript
import { clearEmailCache, clearEmailRedisCache } from "@repo/email";

// Clear memory cache
clearEmailCache();

// Clear Redis cache for specific templates
await clearEmailRedisCache(['/path/to/template.html']);

// Clear all Redis template cache
await clearEmailRedisCache();
```

## 🎨 Branding System

The branding system allows per-user customization stored in MongoDB with the `EmailBranding` model.

### Branding Data Structure

```typescript
interface BrandingData {
  # Logo configuration
  logoSrc?: string;              # Logo image URL
  logoHref?: string;             # Logo click destination
  logoAlt?: string;              # Logo alt text
  
  # Footer information
  senderFooterName?: string;     # Company name in footer
  senderStreetAddress?: string;  # Street address
  senderPlace?: string;          # City
  senderPostCode?: string;       # Postal code
  senderVATorTaxID?: string;     # Tax ID
  senderTelephone?: string;      # Phone number
  senderEmailAddress?: string;   # Contact email
  senderWebAddress?: string;     # Website URL
  
  # Email closing
  senderClosingName?: string;    # Signature line
}
```

### Branding Override Priority

1. **User-specific branding** (from MongoDB)
2. **Environment variable defaults**
3. **Hard-coded fallbacks**

### Branding Integration

Branding is automatically applied during:
- Template rendering (affects header, footer, closing components)
- Transport creation (affects sender information)
- Email composition (affects display names and signatures)

## 🧪 Testing

The package includes comprehensive tests covering all functionality with Vitest.

### Running Tests

```bash
# Run all tests (IMPORTANT: Use vitest, not bun test)
bun run vitest

# Run all tests with coverage
bun run test

# Run specific test directory
bun run vitest src/models/__test__/
bun run vitest src/routes/__test__/

# Run specific test file
bun run vitest src/models/__test__/EmailBranding.test.ts
bun run vitest src/routes/__test__/sendEmail.test.ts

# Run with watch mode
bun run vitest --watch

# Run with detailed output
bun run vitest --reporter=verbose

# IMPORTANT: Do NOT use "bun test" - it runs Bun's native test runner
# which doesn't support Vitest's vi.mock API and will cause errors
```

### Test Coverage

- **117 tests** across 13 test files
- **Config Tests** (18 tests): Configuration management, environment variables, branding resolution
- **Schema Validation** (35 tests): Email templates, branding, and request validation
- **Email Routes** (21 tests): API endpoints for sending emails and managing branding
- **Service Layer** (24 tests): Core email functionality and branding management
- **Model Tests** (4 tests): EmailBranding model and interface validation
- **Utility Tests** (13 tests): Helper functions and type definitions
- **Model Tests** (4 tests): EmailBranding model creation, interface validation, mongoose integration
- **Transport Tests** (4 tests): SMTP connection, configuration validation, branding overrides
- **Template Tests** (3 tests): Template rendering, branding integration, fallback handling
- **Send Email Tests** (7 tests): Email sending, attachments, ICS alternatives, error handling
- **Route Tests** (10+ tests): API endpoints, authentication, validation, health checks

### Important Testing Notes

- **CRITICAL**: Always use `bun run vitest` or `bun run test` instead of `bun test`
- The `bun test` command runs Bun's native test runner which doesn't support Vitest's mocking API
- This causes "vi.mock is not a function" errors in all test files
- Tests include comprehensive mocking of Redis, SMTP transport, MongoDB, and external dependencies
- All tests pass with proper Vitest configuration in `vitest.config.ts`
- Mock setup is handled in `test/setup.ts`
- Coverage reporting works correctly with `bun run test` (uses vitest with coverage)

## 🏗️ Architecture

### Core Components

1. **Processors** (`src/processors/`): Core business logic
   - `transport.ts`: SMTP transporter creation and management
   - `sendEmail.ts`: Email sending with retry logic and error handling
   - `renderEmailTemplate.ts`: Template rendering with caching and branding

2. **Routes** (`src/routes/`): HTTP API endpoints
   - `index.ts`: Hono route definitions with OpenAPI documentation

3. **Services** (`src/services/`): High-level service integrations
   - `sendMailService.ts`: Main email service with attachment validation
   - `branding.ts`: MongoDB branding CRUD operations

4. **Schemas** (`src/schemas/`): Zod validation schemas
   - `sendTemplate.ts`: Email sending request validation
   - `branding.ts`: Branding data validation

5. **Models** (`src/models/`): MongoDB data models
   - `EmailBranding.ts`: Mongoose schema for user branding

6. **Interfaces** (`src/interfaces/`): TypeScript type definitions
   - `smtpInterface.ts`: Email template and message types
   - `branding.ts`: Branding data types

7. **Templates** (`src/templates/`): Email template files
   - Component-based HTML templates with placeholder support

### Key Features Implementation

- **Singleton Transport**: One transporter per process with connection pooling
- **Exponential Backoff**: Automatic retry for 452 rate limit errors (15s, 30s, 60s delays)
- **Attachment Validation**: HTTP HEAD/GET requests to validate URLs before sending
- **HTML-to-Text**: Automatic plain text generation from HTML content
- **Security**: HTML escaping, input validation, and safe placeholder replacement

### Dependencies

- **nodemailer**: SMTP email sending with transport pooling
- **html-to-text**: HTML to plain text conversion
- **hono**: Web framework with OpenAPI integration
- **zod**: Runtime schema validation
- **mongoose**: MongoDB ODM for branding storage
- **vitest**: Testing framework with mocking support
- **Redis**: Optional template caching layer

## 🔧 Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| **SMTP Configuration** |
| `SMTP_HOST` | SMTP server hostname | - | 
| `SMTP_PORT` | SMTP server port | 587 | 
| `SMTP_USER` | SMTP username | - | 
| `SMTP_PASSWORD` | SMTP password | - | 
| `EMAIL_SENDER_NAME` | Default sender display name | "Psyscreen" | 
| **SMTP Security** |
| `SMTP_SECURE` | Use SSL (port 465) | false | 
| `SMTP_REQUIRE_TLS` | Require TLS upgrade | true | 
| `SMTP_TLS_MIN_VERSION` | Minimum TLS version | "TLSv1.2" | 
| `SMTP_REJECT_UNAUTHORIZED` | Reject invalid certificates | true | 
| **SMTP Pooling** |
| `SMTP_POOL` | Enable connection pooling | false | 
| `SMTP_MAX_CONNECTIONS` | Max concurrent connections | 5 | 
| `SMTP_MAX_MESSAGES` | Max messages per connection | 100 | 
| `SMTP_RATE_LIMIT` | Messages per rateDelta period | unlimited | 
| `SMTP_RATE_DELTA` | Rate limiting period (ms) | 1000 | 
| **SMTP Timeouts** |
| `SMTP_CONNECTION_TIMEOUT` | Connection timeout (ms) | 60000 | 
| `SMTP_GREETING_TIMEOUT` | Greeting timeout (ms) | 30000 | 
| `SMTP_SOCKET_TIMEOUT` | Socket timeout (ms) | 60000 | 
| **Template System** |
| `EMAIL_TEMPLATE_FOLDER_PATH` | Template directory path | ./src/templates | 
| `EMAIL_TEMPLATE_CACHE_TTL` | Template cache TTL (seconds) | 0 (no expiry) | 
| `EMAIL_TEMPLATE_CACHE_DEBUG` | Enable cache debugging | false | 
| **Message Configuration** |
| `SMTP_MESSAGE_ID_DOMAIN` | Domain for message IDs | "psyscreen.de" | 
| `SMTP_DEBUG` | Enable SMTP debugging | false | 
| `SMTP_VERIFY_ON_SEND` | Verify transport before sending | false | 
| `SMTP_WORDWRAP` | Text wrapping column | 120 | 
| `SMTP_PRESERVE_NEWLINES` | Preserve newlines in text | false | 
| **Branding Defaults** |
| `EMAIL_LOGO_*` | Logo configuration | - | 
| `EMAIL_SENDER_*` | Sender information | - | 

## Contributing

1. Follow the existing code style and patterns
2. Add tests for new functionality using Vitest
3. Update documentation for API changes
4. Use `bun run vitest` for testing (not `bun test`)
5. Test both template-based and raw HTML email flows
6. Validate branding override functionality

## License

This package is part of the Blueprint Turborepo project and follows the same licensing terms.
