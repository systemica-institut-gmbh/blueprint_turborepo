# Email Package

A robust SMTP email client for the Blueprint Turborepo, built on Nodemailer with support for connection pooling, rate limiting, secure delivery, and template-based emails. The package provides a clean API for sending emails with support for custom branding, HTML templates, inline assets, and attachments.

## 📋 Table of Contents

- [Features](#-features)
- [Installation](#-installation)
- [Quick Start](#-quick-start)
- [Configuration](#-configuration)
- [Templates](#-templates)
- [API Reference](#-api-reference)
- [Testing](#-testing)
- [License](#-license)

## ✨ Features

- **SMTP Client**: Full-featured SMTP client with TLS/SSL support
- **Connection Pooling**: Configurable connection pooling with `SMTP_POOL`
- **Rate Limiting**: Built-in rate limiting to prevent SMTP server overload
- **Security**: Enforced TLS 1.2+ with certificate validation
- **Templating**: Support for HTML email templates with custom branding
- **Error Handling**: Comprehensive error handling with retry logic
- **Debugging**: Built-in debug logging via `SMTP_DEBUG` environment variable
- **HTML to Text**: Automatic conversion of HTML emails to plain text
- **Inline assets**: Deterministic CID generation for inline images/assets
- **ICS support**: Add calendar invites both inline and as attachments
- **Testing**: Test suite using Bun's test runner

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

### Using Email Templates

```typescript
import { createTransport, renderEmailTemplateProcessor, sendEmailProcessor } from "@repo/email";

// Render email template with data
const { html, text } = await renderEmailTemplateProcessor({
  contentFileName: 'welcomeUser',
  baseData: { emailSubject: 'Welcome!' },
  contentData: { userName: 'John Doe' }
});

// Send the rendered template
const transporter = createTransport();
await sendEmailProcessor(transporter, {
  to: 'user@example.com',
  subject: 'Welcome to our service!',
  html,
  text
});
```

## ⚙️ Configuration

### Environment Variables

These map directly to `src/configs/config.ts` via `getConfig()`.

```env
# SMTP basics
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=user@example.com
SMTP_PASSWORD=secret

# Default From identity
EMAIL_SENDER_NAME="Your App"
EMAIL_FROM_ALIAS="Your App"        # optional; defaults to EMAIL_SENDER_NAME
EMAIL_FROM_ADDRESS=user@example.com # optional; defaults to SMTP_USER

# Security
SMTP_SECURE=false                   # true for port 465, otherwise false
SMTP_REQUIRE_TLS=true
SMTP_TLS_MIN_VERSION=TLSv1.2
SMTP_REJECT_UNAUTHORIZED=true

# Connection Pooling and Limits
SMTP_POOL=true                      # default: enabled in non-test envs
SMTP_MAX_CONNECTIONS=5
SMTP_MAX_MESSAGES=100
SMTP_RATE_LIMIT=5
SMTP_RATE_DELTA=1000

# Timeouts (ms)
SMTP_CONNECTION_TIMEOUT=30000
SMTP_GREETING_TIMEOUT=30000
SMTP_SOCKET_TIMEOUT=30000

# Message-ID domain
SMTP_MESSAGE_ID_DOMAIN=example.com

# HTML->Text options
SMTP_WORDWRAP=120
SMTP_PRESERVE_NEWLINES=false

# Debugging
SMTP_DEBUG=false

# Optional validation/processing flags
SMTP_VERIFY_ON_SEND=false
EMAIL_SKIP_URL_VALIDATION=false

# Branding defaults (optional)
EMAIL_LOGO_SRC=
EMAIL_LOGO_HREF=
EMAIL_LOGO_ALT=
EMAIL_SENDER_FOOTER_NAME=
EMAIL_SENDER_STREET_ADDRESS=
EMAIL_SENDER_PLACE=
EMAIL_SENDER_POST_CODE=
EMAIL_SENDER_VAT_OR_TAX_ID=
EMAIL_SENDER_TELEPHONE=
EMAIL_SENDER_EMAIL_ADDRESS=
EMAIL_SENDER_WEB_ADDRESS=
EMAIL_SENDER_CLOSING_NAME=
```

### Programmatic Configuration

A legacy configuration registry exists in `src/configs/config.ts`. Use these helpers:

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

- Unit tests for processors (`createTransporter`, `renderEmailTemplate`, `sendEmail`)
- Service tests for branding and email composition
- Schema tests for request payload validation


## 🏗️ Architecture

The package is organized into the following components:

```
src/
├── configs/          # Configuration management
├── interfaces/       # TypeScript interfaces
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
  senderVATorTaxID?: string; // legacy casing also supported
  senderVatOrTaxId?: string; // preferred casing internally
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

Exports from `src/index.ts`:

- `createTransport(branding?)`
- `verifyTransporter()`
- `sendEmailProcessor(transporter, params)`
- `renderEmailTemplateProcessor(template, options?)`
- `registerEmailRoutes(app)`

### High-level Service API

If you prefer not to manage the transporter or MIME structure directly, you can use the high-level service which composes templates, maps deterministic inline CIDs to attachments, and handles retries:

```typescript
import { sendMailWithAttachments } from "@repo/email/services";

const result = await sendMailWithAttachments({
  userId: "user123",            // optional, used to fetch branding
  body: {
    to: "recipient@example.com",
    subject: "Welcome",
    template: {
      contentFileName: "welcomeUser",
      baseData: { emailSubject: "Welcome" },
      contentData: { userName: "John" },
      greetingsData: { recipientGreetingName: "John" },
    },
    // Inline attachments will be auto-mapped by filename to deterministic CIDs
    attachments: [
      { filename: "logo.png", path: "https://example.com/logo.png" },
    ],
  },
});

if (!result.success) {
  console.error(result.message);
}
console.log("Message-ID:", result.messageId);
```

### Test Coverage

Generate coverage using Bun's runner:

```bash
bun test --coverage
```

## 🏗️ Architecture

### Core Components

1. **Processors**
   - Transport: SMTP connection management
   - Email Sending: Message delivery with retries
   - Template Rendering: HTML template processing

2. **Services**
   - Branding: Custom email branding management
   - Email: High-level email operations with attachment validation

3. **Schemas**
   - Email validation and request schemas
   - Branding data validation

5. **Models** (`src/models/`): MongoDB data models
   - `EmailBranding.ts`: Mongoose schema for user branding

6. **Interfaces** (`src/interfaces/`): TypeScript type definitions
   - `smtpInterface.ts`: Email template and message types
   - `branding.ts`: Branding data types

7. **Templates** (`src/templates/`): Email template files
   - Component-based HTML templates with placeholder support

### Key Features

- **Singleton Transport**: One transporter per process with connection pooling
- **Exponential Backoff**: Automatic retry for 452 rate limit errors (15s, 30s, 60s delays)
- **Attachment Validation**: HTTP HEAD/GET requests to validate URLs before sending
- **HTML-to-Text**: Automatic plain text generation from HTML content
- **Security**: HTML escaping, input validation, and safe placeholder replacement

### Dependencies

- nodemailer: SMTP email sending with transport pooling
- html-to-text: HTML to plain text conversion
- hono, zod, mongoose: Used in routes/services/models within the monorepo

## 🔧 Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| **SMTP Configuration** |
| `SMTP_HOST` | SMTP server hostname | - | 
| `SMTP_PORT` | SMTP server port | 587 | 
| `SMTP_USER` | SMTP username | - | 
| `SMTP_PASSWORD` | SMTP password | - | 
| `EMAIL_SENDER_NAME` | Default sender display name | "Psyscreen" | 

### SMTP Security

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `SMTP_SECURE` | Use SSL (port 465) | false | 
| `SMTP_REQUIRE_TLS` | Require TLS upgrade | true | 
| `SMTP_TLS_MIN_VERSION` | Minimum TLS version | "TLSv1.2" | 
| `SMTP_REJECT_UNAUTHORIZED` | Reject invalid certificates | true | 

### SMTP Pooling

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `SMTP_POOL` | Enable connection pooling | true (non-test), false (test) | 
| `SMTP_MAX_CONNECTIONS` | Max concurrent connections | 5 | 
| `SMTP_MAX_MESSAGES` | Max messages per connection | 100 | 
| `SMTP_RATE_LIMIT` | Messages per rateDelta period | unlimited | 
| `SMTP_RATE_DELTA` | Rate limiting period (ms) | 1000 | 

### SMTP Timeouts

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `SMTP_CONNECTION_TIMEOUT` | Connection timeout (ms) | 60000 | 
| `SMTP_GREETING_TIMEOUT` | Greeting timeout (ms) | 30000 | 
| `SMTP_SOCKET_TIMEOUT` | Socket timeout (ms) | 60000 | 

### Template System

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `EMAIL_TEMPLATE_CACHE_DEBUG` | Enable cache debugging | false | 
| **Message Configuration** |
| `SMTP_MESSAGE_ID_DOMAIN` | Domain for message IDs | "localhost" (if not set) | 
| `SMTP_DEBUG` | Enable SMTP debugging | false | 
| `SMTP_VERIFY_ON_SEND` | Verify transport before sending | false | 
| `SMTP_WORDWRAP` | Text wrapping column | 130 | 
| `SMTP_PRESERVE_NEWLINES` | Preserve newlines in text | false | 
| **Branding Defaults** |
| `EMAIL_LOGO_*` | Logo configuration | - | 
| `EMAIL_SENDER_*` | Sender information | - | 

## License

This package is part of the Blueprint Turborepo project and follows the same licensing terms.
