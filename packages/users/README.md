# @repo/users

User management package for the Blueprint Turborepo application. This package
provides comprehensive user profile management with automatic cipher generation,
data retention policies, and integration with authentication and authorization
systems.

## Purpose

This package handles user profile management and provides:

- User profile creation and management
- Automatic cipher generation for unique user identification
- User details management with extended information
- Data retention and deletion policies
- Integration with authentication system
- User status and account management (lock, archive)
- Cascade deletion for related user data

## Structure

```
src/
├── configs/          # User management configuration (if any)
├── interfaces/       # TypeScript interfaces and types
│   ├── decoded.ts       # Decoded token interfaces
│   └── index.ts
├── middlewares/      # User-related middlewares (if any)
├── models/           # Mongoose schemas for user data
│   ├── user.ts          # Main user model with cipher generation
│   └── userDetails.ts   # Extended user details and information
├── processors/       # User processing logic (if any)
├── routes/           # API route handlers
│   └── users.ts         # User route registration and handlers
├── schemas/          # Zod validation schemas
│   └── user.ts          # User request/response validation
├── services/         # Business logic services
│   └── user.ts          # User management services
└── utils/            # User-related utilities (if any)
```

## Key Features

- **Automatic Cipher Generation**: Each user gets a unique cipher based on
  personal data
- **Data Retention Policy**: Configurable data retention with automated deletion
  schedules
- **Account Management**: Lock, archive, and soft-delete functionality
- **Extended Details**: Separate detailed information storage via UserDetails
- **Cascade Deletion**: Automatic cleanup of related data when users are deleted
- **Virtual Properties**: Computed properties for related data (invoices, etc.)
- **Email Notifications**: Automated emails during deletion process

## Cipher Generation

The package uses an advanced cipher generation system:

1. **Base Cipher**: Generated from first name (1 char) + last name (2 chars) +
   birth year (2 digits)
   - Example: John Doe born 1990 → "JOD90"

2. **Collision Resolution**: If cipher exists, append incremental suffix
   - "JOD90A", "JOD90B", "JOD90C", etc.

3. **Automatic Generation**: Cipher created during user save or manually via
   `generateCipher()`

## Data Retention Policy

The package includes comprehensive data retention features:

### Retention Configuration

```typescript
// Configured in the User model
retentionDays: 30,
emailSchedules: [
  { day: 0, subject: "You've deleted your account", templateName: "deletionDay0" },
  { day: 7, subject: "Reminder: Account deletion in 23 days", templateName: "deletionDay7" },
  { day: 29, subject: "Final Notice: Account deletion tomorrow", templateName: "deletionDay29" }
]
```

### Cascade Deletion

When a user is deleted, the system automatically removes:

- Authentication details (`AuthDetail`)
- Password reset tokens (`ResetPassword`)
- User details (`UserDetails`)
- Associated tickets, notes, and attachments
- Billing profiles and cycles
- Other related user data

## Environment Variables

No specific environment variables required. Uses:

- Standard MongoDB connection from `@repo/shared`
- Email configuration from `@repo/shared` for retention notifications

## Dependencies

This package relies on:

- `@repo/shared` - Shared utilities, security functions, and data retention
  plugin
- `@repo/auth` - Authentication models for cascade deletion
- `mongoose` - MongoDB object modeling
- `zod` - Runtime type validation
- `hono` - Web framework for route handling
