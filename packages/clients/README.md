# @repo/clients

Client management package for the Blueprint Turborepo application. This package
handles client data management with automatic cipher generation for client
identification and tracking.

## Purpose

This package provides comprehensive client management functionality including:

- Client profile creation and management
- Automatic cipher generation for unique client identification
- Client details management with extended information
- Integration with user-based client access control
- Client status tracking (active/inactive)

## Structure

```
src/
├── models/           # Mongoose schemas for client data
│   ├── client.ts        # Main client model with cipher generation
│   ├── clientDetail.ts  # Extended client details and information
│   └── index.ts
├── routes/           # API route handlers
│   └── index.ts      # Client route registration
├── schemas/          # Zod validation schemas
│   └── index.ts      # Client request/response validation
└── services/         # Business logic services
    └── index.ts      # Client management services
```

## Key Features

- **Automatic Cipher Generation**: Each client gets a unique cipher based on
  personal data
- **User-Scoped Clients**: Clients are associated with specific users
  (createdBy)
- **Collision Handling**: Automatic cipher conflict resolution with incremental
  suffixes
- **Client Details**: Separate detailed information storage for extended client
  data
- **Status Management**: Track client status (active/inactive)
- **Referential Integrity**: Proper relationships between clients and their
  details

## Cipher Generation

The package uses a sophisticated cipher generation system:

1. **Base Cipher**: Generated from first name (1 char) + last name (2 chars) +
   birth year (2 digits)
   - Example: John Doe born 1990 → "JOD90"

2. **Collision Resolution**: If cipher exists for the same user, append
   incremental suffix
   - "JOD90A", "JOD90B", "JOD90C", etc.

3. **User Scoping**: Ciphers are unique within each user's client list, not
   globally

## Environment Variables

No specific environment variables required. Uses standard MongoDB connection
from `@repo/shared`.

## Dependencies

This package relies on:

- `@repo/shared` - Shared utilities and security functions
- `mongoose` - MongoDB object modeling
- `zod` - Runtime type validation
- `hono` - Web framework for route handling
