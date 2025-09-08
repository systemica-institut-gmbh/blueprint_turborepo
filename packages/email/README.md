# Email Package

Modern email utilities with templating, branding, and a REST API route.

## Features

- Templating system with base and components: `base.html`, `header.html`, `greeting.html`, `closing.html`, `footer.html`.
- Content templates under `src/templates/contents/` (e.g., `forgotPassword.html`, `userMessage.html`).
- Per-user branding overrides (logo, footer fields, closing name).
- Safe placeholder replacement and optional html-to-text conversion.
- Nodemailer transporter with sane defaults, TLS/SNI, pooling, and optional verification.

## REST API

Route registration: `src/routes/index.ts`

- POST `/api/email/send`
  - Authenticated route (uses `authenticateUser`).
  - Accepts either a `template` payload or raw `html`/`text`.
  - Loads the current user's branding (if any), renders the template with branding, creates a transporter with branding, then sends the email.

- POST `/api/email/send-with-attachments`
  - Authenticated route.
  - Same as `/send`, but also supports `attachments`, `ics`, and addressing passthrough (`cc`, `bcc`, `replyTo`).
  - Use this endpoint whenever you need to include files.


```
Request schema (see `src/schemas/sendTemplate.ts`):Alternate payload


```json
{
  "to": "recipient@example.com",
  "subject": "A Message from a User",
  "template": {
    "contentFileName": "userMessage",
    "greetingsData": {
      "greeting": "Hello, Recipient!"
    },
    "contentData": {
      "title": "You've Received a Message",
      "message": "This is a test message to demonstrate the updated user message template. You can include any details you need here.",
      "senderName": "John Doe",
      "senderEmail": "john.doe@example.com",
      "additionalNote": "This is an automated message. Please do not reply directly to this email."
    }
  }
}
```

### Example: Send using `userMessage.html`

`userMessage.html` expects your main message and optional sender details. The greeting is handled by `components/greeting.html` and uses `greetingsData.recipientGreetingName`.

Request body:

```json
{
  "to": "recipient@example.com",
  "subject": "A Message from a User",
  "template": {
    "contentFileName": "userMessage",
    "baseData": { "emailSubject": "A Message from a User" },
    "greetingsData": { "recipientGreetingName": "Max Mustermann" },
    "contentData": {
      "title": "You've Received a Message",
      "message": "This is a test message to demonstrate the user message template.",
      "senderName": "John Doe",
      "senderEmail": "john.doe@example.com",
      "additionalNote": "Automated message — please do not reply."
    }
  }
}
```

### Example: Send with attachment (PDF)

Use the `POST /api/email/send-with-attachments` endpoint to include attachments. The body below sends the `userMessage` template with a single PDF attachment fetched from a public URL.

```json
{
  "to": "adminuser@gmail.com",
  "subject": "Testing with PDF Attachment",
  "template": {
    "contentFileName": "userMessage",
    "baseData": { "emailSubject": "PDF Test" },
    "greetingsData": { "recipientGreetingName": "Max Mustermann" },
    "contentData": {
      "title": "Testing PDF Attachment",
      "message": "This email should contain a PDF file.",
      "senderName": "Test System",
      "senderEmail": "test@example.com"
    }
  },
  "attachments": [
    {
      "filename": "Public Information.pdf",
      "path": "https://civicus.org/documents/toolkits/Public%20Information.pdf",
      "contentType": "application/pdf",
      "contentDisposition": "attachment"
    }
  ]
}
```

### Addressing passthrough (cc, bcc, replyTo)

The API supports flexible addressing for `to`, `cc`, `bcc`, and `replyTo`:

- String: `"user@example.com"`
- Object: `{ "address": "user@example.com", "name": "User Name" }`
- Array of either shape

Examples:

Minimal strings

```json
{
  "to": "to@example.com",
  "cc": "cc@example.com",
  "bcc": "bcc@example.com",
  "replyTo": "noreply@example.com",
  "subject": "Simple addressing",
  "template": {
    "contentFileName": "userMessage",
    "baseData": { "emailSubject": "Simple addressing" },
    "greetingsData": { "recipientGreetingName": "Alex" },
    "contentData": {
      "title": "Hello",
      "message": "Testing cc/bcc/replyTo as strings.",
      "senderName": "System",
      "senderEmail": "system@example.com"
    }
  }
}
```

Named objects with custom From

```json
{
  "to": { "address": "to@example.com", "name": "Primary Recipient" },
  "from": "Support Team <support@example.com>",
  "cc": { "address": "cc@example.com", "name": "CC User" },
  "bcc": { "address": "auditor@example.com", "name": "Auditor" },
  "replyTo": { "address": "helpdesk@example.com", "name": "Helpdesk" },
  "subject": "Named addressing + custom From",
  "template": {
    "contentFileName": "userMessage",
    "baseData": { "emailSubject": "Named addressing + custom From" },
    "greetingsData": { "recipientGreetingName": "Sam" },
    "contentData": {
      "title": "Hello",
      "message": "Testing address objects and custom From header.",
      "senderName": "Support",
      "senderEmail": "support@example.com"
    }
  }
}
```

Arrays and an attachment

```json
{
  "to": [
    "alice@example.com",
    { "address": "bob@example.com", "name": "Bob B." }
  ],
  "cc": [
    "team@example.com",
    { "address": "manager@example.com", "name": "Manager" }
  ],
  "bcc": ["audit@example.com"],
  "replyTo": [
    "noreply@example.com",
    { "address": "helpdesk@example.com", "name": "Helpdesk" }
  ],
  "subject": "Arrays + attachment",
  "template": {
    "contentFileName": "userMessage",
    "baseData": { "emailSubject": "Arrays + attachment" },
    "greetingsData": { "recipientGreetingName": "Team" },
    "contentData": {
      "title": "Hello",
      "message": "Testing arrays in addressing and a PDF attachment.",
      "senderName": "System",
      "senderEmail": "system@example.com"
    }
  },
  "attachments": [
    {
      "filename": "Public Information.pdf",
      "path": "https://civicus.org/documents/toolkits/Public%20Information.pdf",
      "contentType": "application/pdf",
      "contentDisposition": "attachment"
    }
  ],
  "messageIdSeed": "arrays-att-001"
}
```

## Branding

Branding model (persisted separately) extends the flat `BrandingData` type:

```ts
export interface BrandingData {
  logoSrc?: string;
  logoHref?: string;
  logoAlt?: string;
  senderFooterName?: string;
  senderStreetAddress?: string;
  senderPlace?: string;
  senderPostCode?: string;
  senderVATorTaxID?: string;
  senderTelephone?: string;
  senderEmailAddress?: string;
  senderWebAddress?: string;
  senderClosingName?: string;
}
```

- Route loads current user's branding and passes it to:
  - `renderEmailTemplate(..., { brandingOverrides })`
  - `createTransporter(brandingOverrides)`
- If no branding is found, defaults from config are used (`src/configs/index.ts`).

Utility to compute merged values without side effects: `resolveBranding(branding)` returns `{ headerData, footerData, closingData }`.

## Programmatic Usage

Low-level processors (see `src/processors/`):

```ts
import { createTransporter } from "../processors/createTransporter";
import { renderEmailTemplate } from "../processors/renderEmailTemplateProcessor";
import { sendEmailProcessor } from "../processors/sendEmailProcessor";

// Create branding-aware transporter (branding is optional)
const transporter = createTransporter(/* branding? */);

// Render a template
const { html, text } = await renderEmailTemplate(
  {
    contentFileName: "userMessage",
    baseData: { emailSubject: "Subject" },
    greetingsData: { recipientGreetingName: "Alex" },
    contentData: { message: "Hello!" }
  },
  { brandingOverrides: {/* ...branding */} }
);

// Send
const messageId = await sendEmailProcessor(transporter, {
  to: "user@example.com",
  subject: "Subject",
  html,
  text
});
```

## Templates

- Base/layout: `src/templates/base.html`
- Components: `src/templates/components/{header,greeting,closing,footer}.html`
- Contents: `src/templates/contents/*.html`

New template added: `userMessage.html` with placeholders:
- `title`
- `message`
- `senderName` (optional)
- `senderEmail` (optional)
- `additionalNote` (optional)

## Environment Variables

SMTP and defaults are read from env via `src/configs/index.ts`:

- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`
- TLS options: `SMTP_SECURE`, `SMTP_REQUIRE_TLS`, `SMTP_TLS_MIN_VERSION`, `SMTP_REJECT_UNAUTHORIZED`
- Pooling: `SMTP_POOL`, `SMTP_MAX_CONNECTIONS`, `SMTP_MAX_MESSAGES`, `SMTP_RATE_DELTA`, `SMTP_RATE_LIMIT`
- Timeouts: `SMTP_CONNECTION_TIMEOUT`, `SMTP_GREETING_TIMEOUT`, `SMTP_SOCKET_TIMEOUT`
- Branding defaults: `EMAIL_LOGO_SRC`, `EMAIL_LOGO_HREF`, `EMAIL_LOGO_ALT`, `EMAIL_SENDER_*`
- Optional: `SMTP_MESSAGE_ID_DOMAIN`, `SMTP_DEBUG`, `SMTP_VERIFY_ON_SEND`

## Notes

- The visible From header may include a display name, but the SMTP envelope MAIL FROM uses the authenticated identity to avoid rejections.
- Images: only the logo in `components/header.html` is used by default; content templates avoid inline images.
