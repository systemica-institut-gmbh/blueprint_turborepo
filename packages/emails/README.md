# Email Package

A robust SMTP email client for the Blueprint Turborepo, built on Nodemailer with support for connection pooling, rate limiting, secure delivery, and template-based emails. The package provides a clean API for sending emails with support for custom branding, HTML templates, inline assets, and attachments.

## 📋 Table of Contents

- [Features](#-features)
- [Installation](#-installation)
- [Quick Start](#-quick-start)
- [Configuration](#-configuration)
- [Testing](#-testing)

## ✨ Features

- **SMTP Client**: Full-featured SMTP client with TLS/SSL support and connection pooling
- **Security First**: Comprehensive SSRF protection, attachment security validation, and content-type filtering
- **Rate Limiting**: Built-in rate limiting with configurable limits to prevent SMTP server overload
- **Connection Pooling**: Configurable connection pooling with `SMTP_POOL` for optimal performance
- **Advanced Security**: Enforced TLS 1.2+ with certificate validation and DNS timeout protection
- **Template System**: Support for HTML email templates with custom branding and component-based architecture
- **LRU Caching**: High-performance template caching with automatic eviction and cache statistics
- **Error Handling**: Comprehensive error handling with retry logic and exponential backoff with jitter
- **Debugging**: Built-in debug logging via `SMTP_DEBUG` environment variable with sensitive data redaction
- **HTML to Text**: Automatic conversion of HTML emails to plain text with configurable options
- **Inline Assets**: Deterministic CID generation for inline images/assets with repeatable previews
- **ICS Support**: Add calendar invites both inline and as attachments with full MIME compliance
- **Attachment Security**: Comprehensive attachment validation with size limits, content-type filtering, and SSRF protection
- **Concurrency Control**: Configurable concurrent downloads with semaphore-based rate limiting
- **Branding System**: MongoDB-backed user-specific branding with environment variable fallbacks
- **Testing Suite**: Comprehensive test coverage with Vitest and proper mocking support
- **Performance Optimization**: Template size limits, recipient count validation, and memory-efficient processing
- **Production Ready**: Enterprise-grade security, performance, and reliability features

## 🚀 Installation

```bash
# Install dependencies
bun install
```

## 🚀 Quick Start

```typescript
import { createTransport, sendEmailProcessor, verifyTransporter } from "@repo/email";

// (Optional) verify SMTP connection
await verifyTransporter();

// Create a transporter (singleton-friendly)
const transporter = createTransport();

// Send a simple email (text and/or HTML)
const messageId = await sendEmailProcessor(transporter, {
  to: 'recipient@example.com',
  subject: 'Hello',
  text: 'Hello world',
  html: '<b>Hello world</b>'
});

console.log('Message sent:', messageId);
```

### Email Payload Example

```json
{
  "to": "recipient@example.com",
  "cc": "cc@example.com, another@example.com",
  "bcc": "hidden@example.com",
  "subject": "Project Update + Meeting Invite + Document Attached",
  "fromAlias": "Project Manager",
  "template": {
    "contentFileName": "userMessage",
    "baseData": {
      "emailSubject": "Weekly Project Update"
    },
    "contentData": {
      "title": "Sprint Review & Planning",
      "message": "Great progress this week! Please review the attached status report and join our planning session.",
      "highlights": [
        "Completed user authentication module",
        "Fixed critical performance issues",
        "Deployed new monitoring system"
      ],
      "nextSteps": "Prepare questions for tomorrow's review meeting"
    },
    "greetingsData": {
      "recipientGreetingName": "Team"
    }
  },
  "headers": {
    "X-Priority": "1",
    "X-Campaign-ID": "project-weekly-2025",
    "X-Thread-ID": "sprint-15-review",
    "X-Auto-Response": "no",
    "List-ID": "project-updates.company.com",
    "X-Mailer": "Custom Email Service v2.0"
  },
  "attachments": [
    {
      "filename": "Project_Status_Report.pdf",
      "path": "https://files.example.com/reports/status-report.pdf",
      "contentType": "application/pdf",
      "contentDisposition": "attachment"
    },
    {
      "filename": "Sprint_Metrics.xlsx",
      "path": "https://files.example.com/data/sprint-metrics.xlsx",
      "contentType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "contentDisposition": "attachment"
    },
    {
      "filename": "Architecture_Diagram.png",
      "path": "https://files.example.com/images/architecture.png",
      "contentType": "image/png",
      "contentDisposition": "inline",
      "cid": "architecture-diagram"
    }
  ],
  "ics": "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Company//Email Service//EN\nMETHOD:REQUEST\nBEGIN:VEVENT\nUID:project-review-2025@example.com\nDTSTAMP:20250115T120000Z\nDTSTART:20250116T140000Z\nDTEND:20250116T150000Z\nSUMMARY:Sprint Review Meeting\nDESCRIPTION:Weekly sprint review and planning session\nLOCATION:Conference Room A / Video Call\nORGANIZER;CN=Project Manager:mailto:pm@example.com\nATTENDEE;CN=Team Lead;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:lead@example.com\nATTENDEE;CN=Developer;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:dev@example.com\nEND:VEVENT\nEND:VCALENDAR"
}
```

## ⚙️ Configuration

The email package supports comprehensive configuration through environment variables with sensible defaults and validation. The configuration system supports multiple profiles with inheritance and provides type-safe access to all settings.

### Configuration Hierarchy

1. **Environment Variables** (highest priority)
2. **Profile-specific settings** (from `src/configs/config.ts`)
3. **Default configuration** (fallback values)

### Configuration Profiles

The package supports multiple named configuration profiles that can inherit from each other:

```typescript
import { addConfig, updateConfig, setConfig, getConfig } from "@repo/email/configs";

// 1) Add a new named config profile
addConfig("myProfile");

// 2) Update that profile with overrides (deep-merged with defaults)
updateConfig("myProfile", {
  emailHost: "smtp.example.com",
  emailPort: "587",
  emailUser: "user@example.com",
  emailPassword: "secret",
  cssVariables: { "--primary-color": "#123456" }
});

// 3) Switch active profile
setConfig("myProfile");

// 4) Read the effective config (env vars still take precedence)
const cfg = getConfig();
```

### Configuration Validation

The configuration system includes built-in validation:

- **Required field validation**: Ensures SMTP credentials are provided
- **Circular dependency detection**: Prevents infinite inheritance loops
- **Type safety**: TypeScript interfaces ensure configuration integrity
- **Environment variable parsing**: Proper type conversion and validation

### Security Configuration

The package includes comprehensive security settings:

- **SSRF Protection**: DNS timeout and private IP blocking
- **Attachment Security**: Content-type filtering and size limits
- **Template Security**: Path traversal protection and size limits
- **Credential Security**: Secure handling and redaction in debug logs

### Performance Configuration

Optimize performance with these settings:

- **Connection Pooling**: Configurable pool size and message limits
- **Template Caching**: LRU cache with configurable size limits
- **Concurrency Control**: Semaphore-based download limiting
- **Retry Logic**: Exponential backoff with jitter for reliability

## 🔧 Advanced Usage

### Custom Branding

Customize the appearance of your emails. The `createTransport(branding?)` function accepts a subset of `BrandingData` to override header/footer/closing placeholders used during template rendering.

```typescript
import { createTransport, sendEmailProcessor, renderEmailTemplateProcessor } from "@repo/email";

const branding = {
  logoSrc: "https://example.com/logo.png",
  logoHref: "https://example.com",
  senderFooterName: "Acme Inc",
  senderClosingName: "Acme Team",
};

// Create transporter with branding overrides
const transporter = createTransport(branding);

// Or pass branding to renderEmailTemplate via options
const { html, text } = await renderEmailTemplateProcessor(
  {
    contentFileName: "welcomeUser",
    baseData: { emailSubject: "Welcome!" },
    contentData: { userName: "John" },
  },
  { brandingOverrides: branding }
);

await sendEmailProcessor(transporter, { to: "user@example.com", subject: "Welcome!", html, text });
```

### Template System

Create email templates in `src/templates/` with the following structure:

```
src/templates/
├── base.html              # Base layout template
├── components/           # Reusable components
│   ├── header.html
│   ├── footer.html
│   └── button.html
└── welcome.html          # Example email template
```

Example template (`welcomeUser.html`):
```html
<!--@layout base.html-->
<!--@var {string} userName -->

<h1>Welcome, {{userName}}!</h1>
<p>Thank you for joining our service.</p>
```

### Error Handling & Retries

The sending layer performs transient error detection and retries with exponential backoff for common SMTP 4xx conditions.

### Debugging

Enable debug logging by setting `SMTP_DEBUG=true` in your environment. This will log:
- SMTP connection details (with sensitive data redacted)
- Email sending process and responses
- Any errors or warnings

### ICS Calendar Invites

ICS content is supported via the `ics` field and will be included both as an inline alternative and as an attachment:

```typescript
import { createTransport, sendEmailProcessor } from "@repo/email";

const transporter = createTransport();
await sendEmailProcessor(transporter, {
  to: 'recipient@example.com',
  subject: 'Meeting invite',
  html: '<p>Please join</p>',
  ics: Buffer.from('BEGIN:VCALENDAR...END:VCALENDAR', 'utf-8')
});
```

### Inline Assets (deterministic CIDs)

The renderer detects `src="cid:filename.ext"` references in your HTML and generates deterministic Content-IDs based on a `messageIdSeed` and domain. It also returns an `inline` list so you can map your attachments correctly:

```typescript
import { renderEmailTemplateProcessor, createTransport, sendEmailProcessor } from "@repo/email";

const { html, text, inline } = await renderEmailTemplateProcessor({
  contentFileName: 'welcomeUser',
  baseData: { emailSubject: 'Welcome!' },
  contentData: {},
}, {
  messageIdSeed: 'my-seed',
  messageIdDomain: 'example.com',
});

// Map returned inline content IDs to attachments by filename
const attachments = inline.map(i => ({
  filename: i.filename,
  cid: i.contentId,            // critical for inline images
  contentType: i.contentType,  // best-effort guess
  // content/path must be provided by you if needed
}));

const transporter = createTransport();
await sendEmailProcessor(transporter, {
  to: 'user@example.com',
  subject: 'Hello',
  html,
  text,
  attachments,
});
```

Notes:
- The content ID token is deterministic per filename and seed/domain, making previews repeatable.
- If you also use the higher-level service in `src/services/email.ts`, it auto-maps returned inline CIDs to your attachments by filename.

### Testing

Tests use Bun's native test runner.

```bash
# Install dependencies
bun install

# Run all tests
bun test

# Run a specific file
bun test ./__tests__/emailsServices.test.ts
```

### Test Structure

- **Unit Tests**: Individual processor and service function testing
- **Integration Tests**: Full email sending workflow with mocked SMTP
- **Schema Tests**: Request payload validation and type safety
- **Branding Tests**: User-specific branding functionality
- **Configuration Tests**: Multi-profile configuration system
- **Template Tests**: Template rendering and caching behavior

### Test Configuration

The test suite uses Bun's native test runner with the following configuration:
- **Test Runner**: Bun's native test runner

The package is organized into the following components:

```
src/
├── configs/          # Configuration management
├── models/           # Data models
├── processors/       # Core email processing
│   ├── createTransporter.ts  # SMTP transport setup
│   ├── renderEmailTemplate.ts # Template rendering
│   └── sendEmail.ts          # Email sending logic
├── routes/           # API routes (if applicable)
├── schemas/          # Validation schemas
├── services/         # Business logic
└── templates/        # Email templates
```

### Key Components

1. **Transport Layer**
   - Manages SMTP connections with pooling
   - Handles connection timeouts and retries
   - Implements rate limiting

2. **Template Engine**
   - Supports HTML templates with variables
   - Handles layout inheritance
   - Automatic plain-text generation

3. **Security**
   - Enforces TLS 1.2+
   - Validates email addresses and input
   - Secure handling of credentials

4. **Error Handling**
   - Comprehensive error types
   - Automatic retries for transient failures
   - Detailed logging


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
- **Cache Keys**: `email:tpl:{absolute-file-path}`
- **Cache Bypass**: Use `{ disableTemplateCache: true }` to bypass caching

You can bypass the in-memory template cache during development by either:

- Passing `{ disableTemplateCache: true }` to `renderEmailTemplateProcessor(...)`
- Setting environment variable `EMAIL_TEMPLATE_CACHE_DISABLE=true`

## 🎨 Branding System

The branding system allows per-user customization stored in MongoDB with the `emailBranding` model (see `src/models/branding.ts`).

### Branding Data Structure

```typescript
interface BrandingData {
  // Logo configuration
  logoSrc?: string;
  logoHref?: string;
  logoAlt?: string;

  // Footer information
  senderFooterName?: string;
  senderStreetAddress?: string;
  senderPlace?: string;
  senderPostCode?: string;
  senderVatOrTaxId?: string;
  senderTelephone?: string;
  senderEmailAddress?: string;
  senderWebAddress?: string;

  // Email closing
  senderClosingName?: string;
}
```

### Branding Override Priority

1. User-specific branding (from MongoDB via `src/services/branding.ts`)
2. Environment variable defaults (see Configuration)
3. Code defaults (`configs.default`)

### Branding Integration

Branding is applied during:
- Template rendering (header/footer/closing components)
- Transport creation (default From identity)
- High-level email composition

## 📦 Public API

### Core Exports

The package exports the following core functions from `src/index.ts`:

- `createTransport(branding?)` - Creates a configured SMTP transporter
- `verifyTransporter()` - Verifies SMTP connection health
- `sendEmailProcessor(transporter, params)` - Sends emails with full control
- `renderEmailTemplateProcessor(template, options?)` - Renders HTML email templates
- `registerEmailRoutes(app)` - Registers Hono API routes


### Configuration API

For advanced configuration management:

```typescript
import { addConfig, updateConfig, setConfig, getConfig } from "@repo/email/configs";

// Add and configure a new profile
addConfig("production");
updateConfig("production", {
  emailHost: "smtp.production.com",
  emailPort: "587",
  maxConnections: 10,
  retryConfig: { maxAttempts: 5 }
});

// Switch to the new profile
setConfig("production");

// Get current configuration
const config = getConfig();
```

### Template Management API

For template cache management:

```typescript
import { clearEmailCache, getEmailTemplateCacheSnapshot } from "@repo/email/processors/renderEmailTemplate";

// Clear template cache (useful for development)
clearEmailCache();

// Get cache statistics
const snapshot = await getEmailTemplateCacheSnapshot();
console.log(`Cache hit ratio: ${snapshot.staticCacheStats.hitRatio}`);
```

### Branding API

For user-specific branding management:

```typescript
import { getBrandingForUser, updateBrandingForUser } from "@repo/email/services/branding";

// Get branding for a user
const branding = await getBrandingForUser("user123");

// Update user branding
await updateBrandingForUser("user123", {
  logoSrc: "https://example.com/new-logo.png",
  senderFooterName: "New Company Name"
});
```


The test suite provides comprehensive coverage across all components:
- **Unit Tests**: Individual function and processor testing
- **Integration Tests**: Full email workflow with mocked SMTP
- **Security Tests**: SSRF protection and input validation
- **Performance Tests**: Caching and concurrency behavior
- **Error Handling**: Retry logic and failure scenarios

## 🏗️ Architecture

### Core Components

1. **Configuration Management**
   - Multi-profile configuration system with inheritance
   - Environment variable integration with validation
   - Circular dependency detection and prevention
   - Type-safe configuration resolution

2. **Security Layer**
   - **SSRF Protection**: DNS resolution validation for private IPs
   - **Attachment Security**: Content-type filtering and size limits
   - **Input Validation**: Comprehensive sanitization and validation
   - **Credential Protection**: Secure credential handling and redaction
   - **Path Traversal Protection**: Template path validation

3. **Template Engine**
   - **LRU Caching**: High-performance in-memory template caching
   - **Component System**: Reusable header/footer/closing components
   - **CSS Variables**: Dynamic styling with security validation
   - **HTML Escaping**: XSS protection with safe/unsafe rendering modes
   - **Size Limits**: Configurable template size validation

4. **Email Processing**
   - **Connection Pooling**: Efficient SMTP connection management
   - **Rate Limiting**: Built-in rate limiting with configurable thresholds
   - **Retry Logic**: Exponential backoff with jitter for transient failures
   - **Concurrency Control**: Semaphore-based concurrent download limiting
   - **MIME Compliance**: Full MIME structure with ICS calendar support

5. **Branding System**
   - **MongoDB Integration**: User-specific branding storage
   - **Fallback Hierarchy**: User → Environment → Code defaults
   - **Transaction Safety**: Consistent database transaction handling
   - **Input Validation**: Field whitelisting and length validation

### Advanced Features

- **Performance Optimization**: Template caching, connection pooling, and memory-efficient processing
- **Production Ready**: Enterprise-grade security, monitoring, and error handling
- **Scalability**: Configurable concurrency limits and resource management
- **Observability**: Comprehensive debug logging with sensitive data redaction
- **Testing**: Full test coverage with bun:test and proper mocking support

### Security Features

- **Network Security**: Private IP blocking, DNS timeout protection
- **Content Security**: Attachment type validation, size limits, and content filtering
- **Input Security**: Header injection prevention, XSS protection, and path traversal protection
- **Credential Security**: Secure storage, redaction in logs, and access control
- **DoS Protection**: Request limits, timeout controls, and resource exhaustion prevention

### Dependencies

- **nodemailer**: SMTP email sending with transport pooling
- **html-to-text**: HTML to plain text conversion
- **hono, zod, mongoose**: Used in routes/services/models within the monorepo

## 🔧 Environment Variables

### SMTP Configuration

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `SMTP_HOST` | SMTP server hostname | - | ✅ |
| `SMTP_PORT` | SMTP server port | 587 | ✅ |
| `SMTP_USER` | SMTP username | - | ✅ |
| `SMTP_PASSWORD` | SMTP password | - | ✅ |
| `EMAIL_SENDER_NAME` | Default sender display name | "Psyscreen" | 

### SMTP Security

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `SMTP_SECURE` | Use SSL (port 465) | false | 
| `SMTP_REQUIRE_TLS` | Require TLS upgrade | true | 
| `SMTP_TLS_MIN_VERSION` | Minimum TLS version | "TLSv1.2" | 
| `SMTP_REJECT_UNAUTHORIZED` | Reject invalid certificates | true | 
| `SMTP_DNS_TIMEOUT` | DNS lookup timeout (ms) | 5000 | 

### SMTP Pooling

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `SMTP_POOL` | Enable connection pooling | true (non-test), false (test) | 
| `SMTP_MAX_CONNECTIONS` | Max concurrent connections | 5 | 
| `SMTP_MAX_MESSAGES` | Max messages per connection | 100 | 
| `SMTP_RATE_LIMIT` | Messages per rateDelta period | unlimited | 
| `SMTP_RATE_DELTA` | Rate limiting period (ms) | 1000 | 
| `SMTP_KEEP_ALIVE` | Keep single connection alive | true (no pool), false (pool) | 

### SMTP Timeouts

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `SMTP_CONNECTION_TIMEOUT` | Connection timeout (ms) | 60000 | 
| `SMTP_GREETING_TIMEOUT` | Greeting timeout (ms) | 30000 | 
| `SMTP_SOCKET_TIMEOUT` | Socket timeout (ms) | 60000 | 

### Security & Limits

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `SMTP_MAX_RECIPIENTS` | Maximum recipients per email | 100 | 
| `EMAIL_MAX_ATTACHMENT_SIZE` | Max attachment size (bytes) | 10MB | 
| `EMAIL_MAX_TEMPLATE_SIZE` | Max template size (bytes) | 1MB | 
| `EMAIL_ALLOWED_CONTENT_TYPES` | Allowed attachment content types | image/, application/pdf, text/plain | 
| `EMAIL_MAX_CONCURRENT_DOWNLOADS` | Max concurrent attachment downloads | 3 | 
| `EMAIL_DOWNLOAD_TIMEOUT` | Attachment download timeout (ms) | 30000 | 
| `EMAIL_SKIP_URL_VALIDATION` | Skip URL validation for attachments | false | 

### Template System

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `EMAIL_TEMPLATE_CACHE_DEBUG` | Enable template cache debugging | false | 
| `EMAIL_TEMPLATE_CACHE_DISABLE` | Disable template caching | false | 

### Message Configuration

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `SMTP_MESSAGE_ID_DOMAIN` | Domain for message IDs | "localhost" (if not set) | 
| `SMTP_DEBUG` | Enable SMTP debugging | false | 
| `SMTP_VERIFY_ON_SEND` | Verify transport before sending | false | 
| `SMTP_WORDWRAP` | Text wrapping column | 130 | 
| `SMTP_PRESERVE_NEWLINES` | Preserve newlines in text | false | 
### Branding Defaults

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `EMAIL_FROM_ALIAS` | Default sender alias | `EMAIL_SENDER_NAME` | 
| `EMAIL_FROM_ADDRESS` | Default from address | `SMTP_USER` | 
| `EMAIL_LOGO_SRC` | Logo image URL | - | 
| `EMAIL_LOGO_HREF` | Logo link URL | - | 
| `EMAIL_LOGO_ALT` | Logo alt text | - | 
| `EMAIL_SENDER_FOOTER_NAME` | Footer sender name | - | 
| `EMAIL_SENDER_STREET_ADDRESS` | Footer street address | - | 
| `EMAIL_SENDER_PLACE` | Footer city/place | - | 
| `EMAIL_SENDER_POST_CODE` | Footer postal code | - | 
| `EMAIL_SENDER_VAT_OR_TAX_ID` | Footer VAT/tax ID | - | 
| `EMAIL_SENDER_TELEPHONE` | Footer telephone | - | 
| `EMAIL_SENDER_EMAIL_ADDRESS` | Footer email address | - | 
| `EMAIL_SENDER_WEB_ADDRESS` | Footer website | - | 
| `EMAIL_SENDER_CLOSING_NAME` | Email closing name | - | 

### Retry Configuration

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `EMAIL_MAX_RETRY_ATTEMPTS` | Maximum retry attempts | 3 | 
| `EMAIL_RETRY_BASE_DELAY_MS` | Base retry delay (ms) | 15000 | 
| `EMAIL_RETRY_MAX_DELAY_MS` | Maximum retry delay (ms) | 60000 | 
| `EMAIL_RETRY_JITTER_FACTOR` | Retry jitter factor | 0.5 | 

This package is part of the Blueprint Turborepo project and follows the same licensing terms.
