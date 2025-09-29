# @repo/cookies

Cookie consent management package for the Blueprint Turborepo application. This
package provides comprehensive cookie consent functionality including consent
tracking, preference management, and compliance features.

## Purpose

This package handles cookie consent management and provides:

- Cookie consent tracking and storage
- User preference management for different cookie categories
- Consent versioning for policy updates
- Essential and external cookie categorization
- Compliance with privacy regulations (GDPR, CCPA, etc.)
- Integration with user management system

## Structure

```
src/
├── configs/          # Cookie management configuration
│   └── index.ts      # Cookie configuration exports
├── interfaces/       # TypeScript interfaces and types
│   ├── cookie.ts         # Cookie-related interfaces
│   ├── cookieConsent.ts  # Cookie consent interfaces
│   └── index.ts
├── models/           # Mongoose schemas for cookie data
│   ├── CookieConsent.ts  # Cookie consent tracking model
│   └── index.ts
├── routes/           # API route handlers
│   └── index.ts      # Cookie consent route registration
├── schemas/          # Zod validation schemas
│   └── index.ts      # Cookie consent validation schemas
└── services/         # Business logic services
    └── index.ts      # Cookie consent management services
```

## Key Features

- **Consent Tracking**: Track user consent for different cookie categories
- **Category Management**: Separate handling for essential and external cookies
- **Version Control**: Track consent versions for policy updates
- **Source Tracking**: Record how consent was obtained (manual, default,
  imported, migrated)
- **Auto-Timestamps**: Automatic tracking of consent and update timestamps
- **User Association**: Link consent preferences to specific users

## Cookie Categories

### Essential Cookies

Always required cookies that cannot be declined:

- Session management
- Security features
- Basic functionality
- Authentication state

### External Cookies

Optional cookies that require user consent:

- **Analytics**: Website usage tracking
- **Marketing**: Personalized advertising
- **Social Media**: Social platform integration
- **Advertising**: Targeted advertisements
- **Performance**: Performance monitoring

## Consent Sources

Track how consent was obtained:

- **manual**: User actively made choices through UI
- **default**: Default settings applied
- **imported**: Imported from another system
- **migrated**: Migrated from previous version

## Environment Variables

No specific environment variables required. Uses standard MongoDB connection
from `@repo/shared`.

## Dependencies

This package relies on:

- `@repo/shared` - Shared utilities and configurations
- `mongoose` - MongoDB object modeling
- `zod` - Runtime type validation
- `hono` - Web framework for route handling
