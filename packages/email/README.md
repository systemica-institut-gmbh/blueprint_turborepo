# Email Package

A robust SMTP email client for the Blueprint Turborepo, built on Nodemailer with support for connection pooling, rate limiting, secure delivery, and template-based emails. The package provides a clean API for sending emails with support for custom branding, HTML templates, and attachments.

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
- **Testing**: Comprehensive test suite using Bun's test runner

## 🚀 Installation

```bash
# Install dependencies
bun install
```

## 🚀 Quick Start

```typescript
import { createTransport } from "@repo/email";

// Create a transporter instance with default configuration
const transporter = createTransport();

// Send a simple email
try {
  const info = await transporter.sendMail({
    from: 'sender@example.com',
    to: 'recipient@example.com',
    subject: 'Hello',
    text: 'Hello world',
    html: '<b>Hello world</b>'
  });
  
  console.log('Message sent:', info.messageId);
} catch (error) {
  console.error('Error sending email:', error);
}
```

### Using Email Templates

```typescript
import { renderEmailTemplate, sendEmail } from "@repo/email";

// Render email template with data
const { html, text } = await renderEmailTemplate({
  contentFileName: 'welcome',
  baseData: { emailSubject: 'Welcome!' },
  contentData: { userName: 'John Doe' }
});

// Send the rendered template
await sendEmail({
  to: 'user@example.com',
  subject: 'Welcome to our service!',
  html,
  text
});
```

## ⚙️ Configuration

### Environment Variables

```env
# Required Settings
SMTP_HOST=smtp.example.com       # SMTP server hostname
SMTP_PORT=587                    # SMTP port (587 for TLS, 465 for SSL)
SMTP_USER=user                   # SMTP username
SMTP_PASSWORD=password           # SMTP password
EMAIL_FROM="Name <from@example.com>"  # Default sender

# Security
SMTP_SECURE=false                # Use SSL (true for port 465)
SMTP_REQUIRE_TLS=true            # Require TLS
SMTP_TLS_MIN_VERSION=TLSv1.2     # Minimum TLS version
SMTP_REJECT_UNAUTHORIZED=true    # Verify SSL certificate

# Connection Pooling
SMTP_POOL=true                   # Enable connection pooling
SMTP_MAX_CONNECTIONS=5           # Max connections in pool
SMTP_MAX_MESSAGES=100            # Max messages per connection

# Rate Limiting
SMTP_RATE_LIMIT=5                # Max messages per rateDelta
SMTP_RATE_DELTA=1000             # Time window in ms for rate limiting

# Timeouts (milliseconds)
SMTP_CONNECTION_TIMEOUT=30000    # Connection timeout
SMTP_GREETING_TIMEOUT=30000      # SMTP greeting timeout
SMTP_SOCKET_TIMEOUT=30000        # Socket timeout

# Debugging
SMTP_DEBUG=false                 # Enable debug logging
```

### Configuration File

For more advanced configuration, you can use a configuration object:

```typescript
import { setConfig } from "@repo/email/configs";

setConfig({
  emailHost: 'smtp.example.com',
  emailPort: '587',
  emailUser: 'user',
  emailPassword: 'password',
  emailFrom: 'sender@example.com',
  // ... other options
});
```

## 🔧 Advanced Usage

### Custom Branding

Customize the appearance of your emails with branding:

```typescript
import { createTransport } from "@repo/email";

const transporter = createTransport({
  companyName: 'Acme Inc',
  logoUrl: 'https://example.com/logo.png',
  // ... other branding options
});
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

Example template (`welcome.html`):
```html
<!--@layout base.html-->
<!--@var {string} userName -->

<h1>Welcome, {{userName}}!</h1>
<p>Thank you for joining our service.</p>
```

### Error Handling

Handle different types of email sending errors:

```typescript
try {
  await transporter.sendMail({ /* ... */ });
} catch (error) {
  if (error.code === 'ECONNECTION') {
    console.error('Connection error:', error.message);
  } else if (error.responseCode === 421) {
    console.error('Server busy, retrying...');
  } else {
    console.error('Failed to send email:', error);
  }
}
```

### Debugging

Enable debug logging by setting `SMTP_DEBUG=true` in your environment. This will log:
- SMTP connection details (with sensitive data redacted)
- Email sending process and responses
- Any errors or warnings

### Testing

When writing tests, you can use the mock transport:

```typescript
import { createTransport } from "@repo/email";

// In your test setup
const mockTransporter = createTransport({
  // Test configuration
});

// Mock the sendMail method
mockTransporter.sendMail = jest.fn().mockResolvedValue({
  messageId: 'test-message-id',
  response: '250 OK: Message sent'
});

## 🧪 Testing

The package includes a comprehensive test suite using Bun's test runner. To run the tests:

```bash
# Install test dependencies
bun install

# Run all tests
bun test


# Run specific test file
bun test ./src/__tests__/my-test.test.ts
```

### Test Structure

- **Unit Tests**: Test individual functions and components
- **Integration Tests**: Test email sending with a test SMTP server
- **Template Tests**: Verify template rendering and variable substitution
- **Error Handling**: Test error scenarios and edge cases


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

**Cache Management:**
```typescript
import { clearEmailCache } from "@repo/email";

// Clear memory cache
clearEmailCache();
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

# Run all tests with coverage
bun  test

# Run specific test directory
bun test src/models/__test__/
bun test src/routes/__test__/

# Run specific test file
bun test src/models/__test__/EmailBranding.test.ts
bun test src/routes/__test__/sendEmail.test.ts



```

### Test Coverage

- **108 tests** across 13 test files with 100% pass rate
- **Core Tests** (4 tests): Package exports and interface validations
- **Configuration** (18 tests): Configuration management, environment variables, and branding resolution
- **Schema Validation** (35 tests):
  - Branding schema (11 tests)
  - Email template schema (24 tests)
- **API Routes** (8 tests):
  - SMTP health checks (2 tests)
  - Branding management (3 tests)
  - Email sending (3 tests)
- **Services** (22 tests):
  - Branding service (10 tests)
  - Email service (12 tests)
- **Models** (3 tests): EmailBranding model and interface validation
- **Processors** (9 tests):
  - Transport creation (4 tests)
  - Template rendering (4 tests)
  - Email sending (5 tests)
- **Type Definitions** (2 tests): HTML to text type definitions
- **Template Tests** (3 tests): Template rendering, branding integration, fallback handling
- **Send Email Tests** (7 tests): Email sending, attachments, ICS alternatives, error handling
- **Route Tests** (10+ tests): API endpoints, authentication, validation, health checks
- **Template Tests** (3 tests): Template rendering, branding integration, fallback handling
- **Send Email Tests** (7 tests): Email sending, attachments, ICS alternatives, error handling
- **Route Tests** (10+ tests): API endpoints, authentication, validation, health checks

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
| `SMTP_POOL` | Enable connection pooling | false | 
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

## License

This package is part of the Blueprint Turborepo project and follows the same licensing terms.
