# Email Package

Provides email utilities:
- createTransporter
- renderEmailTemplateProcessor
- sendEmailProcessor

Templates live in `src/templates/email/` and can be overridden via config.

## Usage

The package exposes low-level processors so you can tailor email sending to your needs.

```ts
import { createTransporter, renderEmailTemplateProcessor, sendEmailProcessor } from "@repo/email";

// 1) Create transporter (reads SMTP config from env via your app's config)
const transporter = createTransporter();

// 2) Render an HTML template (from src/templates/email/contents)
const html = await renderEmailTemplateProcessor({
  contentFileName: "paymentReminderFormal",
  baseData: { emailSubject: "Payment reminder" },
  greetingsData: { recipientGreetingName: "Jane" },
  contentData: {
    invoiceId: "INV-1001",
    amount: "$120.00",
    dueDate: "2025-09-30",
    company: "Blueprint",
  },
});

// 3) Send the email
await sendEmailProcessor(transporter, {
  to: "user@example.com",
  subject: "Payment reminder",
  html,
  // Optional: cc, bcc, replyTo, attachments
});
```

### Available templates

Place your content templates under `src/templates/email/contents/`. Examples included:

- contactCreated, emailConfirmation, forgotPassword, passwordReset
- paymentReminder, paymentReminderFormal, invoice, invoiceReminderDue, invoiceReminderFriendly
- trialPeriodStart, trialPeriodEnd, subscription-renew
- eventBookingConfirmation, eventBookingUpdate, eventBookingCancel
- ticketConfirmation, ticketDuplicate, ticketMultipleOpened, ticketReply
- paidCycleStart, paidCycleEnd, lockedProfile, keyRotationFailed, keyRotationNotWorking, welcomeUser

### Overriding templates and styles

You can override the default template folder and CSS variables via config:

```ts
import { getConfig } from "@repo/email/configs/email";

const cfg = getConfig();
// cfg.templateFolderPath: set via env or programmatically to point to a different template directory
// cfg.cssVariables: provide custom CSS variable values (e.g., --text-color)
```

Base/components used by all templates live under:
- `src/templates/email/base.html`
- `src/templates/email/components/{header,greeting,closing,footer}.html`
