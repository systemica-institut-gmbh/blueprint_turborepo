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

- POST `/api/email/send-with-attachments`
  - Authenticated route.
  - Supports either a `template` payload or raw `html`/`text`.
  - Supports real file `attachments`, iCalendar `ics`, and addressing passthrough (`cc`, `bcc`, `replyTo`).
  - Attachment URLs are preflight-checked (HTTP(S) HEAD/GET) before sending.

- GET `/api/email/smtp-health`
  - Authenticated route.
  - Verifies SMTP connectivity using `verifyTransporter()` and returns `{ ok: true }` or `{ ok: false, error }`.

- POST `/api/email/templates/cache/clear`
  - Authenticated route.
  - Clears template caches. Body: `{ paths?: string[], memory?: boolean (default true), redis?: boolean (default true) }`.

- GET `/api/email/templates/cache/snapshot`
  - Authenticated route.
  - Returns current cache keys: `{ memoryKeys: string[], redisKeys?: string[] }` (if Redis available).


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

Constraint for `from`:

- `from` must be a plain email string (e.g., `"support@example.com"`) or be omitted to use the transport default. Display-name format (e.g., `"Support <support@example.com>"`) is not accepted by the request schema. Visible display name is derived from branding or can be provided via the transport default.

Examples:

Minimal strings

```json
{
  "to": "to@example.com",
  "cc": "cc@example.com",
  "bcc": "bcc@example.com",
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



### Example: Send with PDF attachment and ICS invite

Use `POST /api/email/send-with-attachments` with `Content-Type: application/json`.

```json
{
  "to": "eng.asadsiddique@gmail.com",
  "cc": "team@example.com",
  "bcc": "audit@example.com",
  "subject": "Project Sync + Attachment + Invite",
  "template": {
    "contentFileName": "userMessage",
    "baseData": { "emailSubject": "Project Sync" },
    "contentData": {
      "title": "Meeting Details",
      "message": "Please find the attached PDF and the calendar invite.",
      "senderName": "Support Team",
      "senderEmail": "support@example.com",
      "additionalNote": "additionalt testing note"
    },
    "greetingsData": { "recipientGreetingName": "Alex" }
  },
  "headers": {
    "X-Campaign": "spring-launch",
    "X-Thread": "project-sync-2025-09"
  },
  "attachments": [
    {
      "filename": "Public Information.pdf",
      "path": "https://civicus.org/documents/toolkits/Public%20Information.pdf",
      "contentType": "application/pdf",
      "contentDisposition": "attachment"
    }
  ],
  "ics": "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//yourapp//EN\nMETHOD:REQUEST\nBEGIN:VEVENT\nUID:sync-20250908@example.com\nDTSTAMP:20250908T080000Z\nDTSTART:20250908T090000Z\nDTEND:20250908T093000Z\nSUMMARY:Project Sync\nDESCRIPTION:Quick sync on project status\nLOCATION:Video Call\nORGANIZER;CN=Support Team:mailto:support@example.com\nATTENDEE;CN=Alex Example;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:alex@example.com\nEND:VEVENT\nEND:VCALENDAR"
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

### Template caching (memory + Redis)

Raw template files are cached to memory and (optionally) Redis to minimize disk reads.

- In-memory cache: a Map keyed by absolute template file path.
- Redis cache (optional): keys prefixed with `email:tpl:<absolute-path>`; populated on first miss.
- TTL: `EMAIL_TEMPLATE_CACHE_TTL` (seconds). If `> 0`, Redis entries use EX TTL; if `0`/unset, entries are persistent.
- Debug logs: set `EMAIL_TEMPLATE_CACHE_DEBUG=true` to get `[TplCache]` HIT/MISS/BYPASS/SET logs.
- Bypass per-call: pass `{ disableTemplateCache: true }` to `renderEmailTemplate(...)` to read from disk only (no cache writes for that call).
- Clear caches:
  - Code: `clearEmailCache()` (memory), `await clearEmailRedisCache(paths?)` (Redis).
  - API: `POST /api/email/templates/cache/clear`.
  - Snapshot: `GET /api/email/templates/cache/snapshot`.

## Operational guidance

- SMTP pacing (to avoid 452 rate limits): configure pooling and rate options in env via `src/configs/index.ts`:
  - `SMTP_POOL=true`
  - `SMTP_MAX_CONNECTIONS=1`
  - `SMTP_MAX_MESSAGES=10`
  - `SMTP_RATE_LIMIT=1`
  - `SMTP_RATE_DELTA=5000`
- Retries on transient throttling: server employs exponential backoff (15s, 30s, 60s) for 452 errors in `sendMailService.ts`.
- Debugging:
  - `SMTP_DEBUG=true` to log send results and selected internals.
  - `SMTP_VERIFY_ON_SEND=true` to verify the transporter before sending.
  - Use `/api/email/smtp-health` to validate connectivity.

## Notes

- The visible From header may include a display name, but the SMTP envelope MAIL FROM uses the authenticated identity to avoid rejections.
- Images: only the logo in `components/header.html` is used by default; content templates avoid inline images.
