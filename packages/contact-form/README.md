# @repo/contact-form

Contact form handling package for the Blueprint Turborepo application. This
package provides functionality for processing contact form submissions with
email notifications and file attachments.

## Purpose

This package handles contact form submissions and provides:

- Contact form data processing and validation
- Email notification system with HTML templates
- File attachment handling for contact submissions
- Integration with email processing pipeline
- Customizable email templates for contact notifications

## Structure

```
src/
├── routes/           # API route handlers
│   └── index.ts      # Contact form route registration
├── schemas/          # Zod validation schemas
│   └── index.ts      # Contact form validation schemas
└── services/         # Business logic services
    └── index.ts      # Contact form processing service
```

## Key Features

- **Form Validation**: Comprehensive validation of contact form data using Zod
  schemas
- **Email Processing**: Automatic email notifications with HTML templates
- **File Attachments**: Support for file uploads with contact form submissions
- **Template Integration**: Uses shared email template system for consistent
  styling
- **Memory-Efficient**: Handles file attachments in memory without disk storage
- **Customizable Recipients**: Configurable email recipients for form
  submissions

## Email Template Integration

The package uses the shared email template system with the following structure:

- **Template Name**: `contactCreated`
- **Subject**: "Neue Anfrage" (New Inquiry)
- **Template Data**:
  - `titlePrefix`: Optional title prefix
  - `title`: Optional title
  - `firstName`: Contact's first name
  - `lastName`: Contact's last name
  - `email`: Contact's email
  - `message`: Contact's message

## File Attachment Handling

- Supports any file type through `File` interface
- Processes attachments in memory (no disk storage)
- Converts `File` objects to `Buffer` for email attachment
- Preserves original filename and content type
- Automatic cleanup (no temporary files)

## Environment Variables

Uses shared email configuration from `@repo/shared`:

```env
# Email Configuration (handled by @repo/shared)
SMTP_HOST=your-smtp-host
SMTP_PORT=587
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
EMAIL_FROM=noreply@yourcompany.com
```

## Dependencies

This package relies on:

- `@repo/shared` - Email processing and template rendering
- `zod` - Runtime type validation
- `hono` - Web framework for route handling
- `nodemailer` (via shared) - Email sending functionality
