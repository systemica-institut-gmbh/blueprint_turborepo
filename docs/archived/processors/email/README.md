# Email Processing Module Documentation

This document explains the email processing module, which includes rendering
email templates, sending emails via SMTP, and managing configurations. The
module uses Nodemailer for email delivery and supports dynamic template
rendering with caching.

---

## Table of Contents

1. [Configuration](#configuration)
2. [Template Rendering](#template-rendering)
3. [Sending Emails](#sending-emails)
4. [Examples](#examples)
5. [Error Handling](#error-handling)
6. [Dependencies](#dependencies)

---

## Configuration

Managed via `emailConfig.ts`. Includes SMTP settings, template paths, and sender
details.

### Key Functions

| Function               | Description                                                                |
| ---------------------- | -------------------------------------------------------------------------- |
| `setConfig(configKey)` | Activates a configuration profile (e.g., `default`, `incidentManagement`). |
| `getConfig()`          | Returns the active configuration.                                          |
| `addConfig(configKey)` | Creates a new empty configuration profile.                                 |
| `updateConfig()`       | Updates an existing configuration (shallow merge).                         |

### Example Setup

```typescript
import { setConfig, updateConfig } from "@blueprint/config/emailConfig";

// Use the 'default' configuration
setConfig("default");

// Customize SMTP settings
updateConfig("default", {
  emailHost: "smtp.example.com",
  emailPort: 587,
  emailFrom: "no-reply@company.com",
});
```

### Environment Variables

```env
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=admin@company.com
EMAIL_PASSWORD=********
LIVE_LINK=https://company.com/logo.png
```

---

## Template Rendering

Uses cached HTML templates with placeholder replacement.

### Key Files/Functions

- **`renderEmailTemplateProcessor`**: Generates email HTML from templates.

### Template Structure

```
templates/email/
├── base.html                // Base template
├── components/
│   ├── header.html          // Header section
│   ├── greeting.html        // Greeting section
│   ├── closing.html         // Closing section
│   └── footer.html          // Footer section
└── contents/
    └── [template-name].html // Dynamic content (e.g., "welcome.html")
```

### Example: Render an Email

```typescript
import { renderEmailTemplateProcessor } from "@blueprint/email/renderEmailTemplateProcessor";

const htmlContent = await renderEmailTemplateProcessor({
  contentFileName: "welcome", // Refers to templates/email/contents/welcome.html
  contentData: { userName: "John Doe" },
  greetingsData: { title: "Welcome!" },
});
```

---

## Sending Emails

Uses Nodemailer with connection pooling and rate limiting.

### Key Functions

- **`createTransporter`**: Creates a reusable SMTP transporter.
- **`sendEmailProcessor`**: Sends emails with attachments and CC/BCC support.

### Example Workflow

```typescript
import { createTransporter } from "@blueprint/email/createTransporter";
import { sendEmailProcessor } from "@blueprint/email/sendEmailProcessor";

// 1. Create transporter
const transporter = createTransporter();

// 2. Send email
const messageId = await sendEmailProcessor(transporter, {
  to: "user@example.com",
  subject: "Welcome!",
  html: htmlContent,
  attachments: [
    {
      filename: "guide.pdf",
      path: "/documents/guide.pdf",
    },
  ],
});
```

### Attachment Format

```typescript
attachments: [
  {
    filename: "file.txt",
    path: "/path/to/file.txt", // File path
    content: "Hello World", // Raw content (alternative to `path`)
    encoding: "utf8", // Optional encoding
  },
];
```

---

## Examples

### Full Workflow

```typescript
// 1. Configure
import { setConfig } from "@blueprint/config/emailConfig";
setConfig("default");

// 2. Render template
const html = await renderEmailTemplateProcessor({
  contentFileName: "invoice",
  contentData: { invoiceId: "INV-001" },
});

// 3. Send email
const transporter = createTransporter();
await sendEmailProcessor(transporter, {
  to: "client@example.com",
  subject: "Your Invoice",
  html: html,
});
```

---

## Error Handling

- **Missing Templates**: Falls back to default templates if custom paths are
  inaccessible.
- **SMTP Errors**: Throws `Failed to send email` with Nodemailer error details.
- **Configuration Validation**: Fails early if SMTP credentials are missing.

---

## Dependencies

- **Nodemailer**: Email delivery and SMTP management.
- **Connection Pooling**: Reusable SMTP connections for high throughput.
- **Placeholder Engine**: `replacePlaceholders` utility for template variable
  injection.

---

This documentation covers core workflows. For advanced use cases (e.g., custom
template engines), refer to inline code comments.
