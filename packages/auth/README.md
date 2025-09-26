# @repo/auth

Authentication and authorization package for the Blueprint Turborepo
application. This package provides comprehensive authentication functionality
including user authentication, authorization, multi-factor authentication (MFA),
and security features.

## Purpose

This package handles all authentication and authorization concerns across the
application, including:

- User authentication (login/logout)
- Password management and reset functionality
- Multi-factor authentication (TOTP, Passkeys, Recovery codes)
- Google OAuth integration
- Role-based access control
- Security utilities (JWT, token generation)
- Authentication middlewares

## Structure

```
src/
├── configs/           # Authentication configuration
│   ├── auth.ts       # Main auth configuration
│   ├── totp.ts       # TOTP (Time-based OTP) configuration
│   └── index.ts
├── interfaces/        # TypeScript interfaces and types
│   ├── auth.ts       # Authentication interfaces
│   ├── authConfig.ts # Auth configuration types
│   ├── totp.ts       # TOTP-related types
│   └── index.ts
├── middlewares/       # Authentication middlewares
│   └── index.ts
├── models/           # Mongoose schemas for auth data
│   ├── authDetail.ts     # User authentication details
│   ├── passkey.ts        # Passkey authentication
│   ├── password.ts       # Password management
│   ├── resetPassword.ts  # Password reset tokens
│   ├── role.ts          # User roles and permissions
│   ├── totp.ts          # TOTP secrets and settings
│   └── index.ts
├── processors/       # Authentication processing logic
│   ├── google/       # Google OAuth integration
│   ├── passkey/      # Passkey authentication processing
│   ├── recovery/     # Recovery code processing
│   └── totp/         # TOTP processing and validation
├── routes/           # API route handlers
│   ├── __test__/     # Route tests
│   └── index.ts
├── schemas/          # Zod validation schemas
│   ├── auth.ts       # Authentication request/response schemas
│   ├── password.ts   # Password-related schemas
│   ├── totp.ts       # TOTP schemas
│   └── index.ts
├── services/         # Business logic services
│   ├── auth.ts       # Core authentication service
│   ├── passkey.ts    # Passkey service
│   ├── totp.ts       # TOTP service
│   └── index.ts
└── utils/            # Authentication utilities
    └── security/     # Security utilities
        ├── generateToken.ts  # Token generation
        ├── jwt.ts           # JWT utilities
        └── index.ts
```

## Key Features

- **Multi-Factor Authentication**: Support for TOTP, Passkeys, and recovery
  codes
- **OAuth Integration**: Google OAuth2 authentication flow
- **Password Management**: Secure password hashing, validation, and reset
  functionality
- **Role-Based Access Control**: Flexible role and permission system
- **Security Utilities**: JWT token management, secure token generation
- **Session Management**: Integration with Redis-based session storage

## Basic Usage

### Authentication Middleware

```typescript
import { authenticateUser } from "@repo/auth/middlewares";
import { RoleEnum } from "@repo/auth/constants";

// Allow unauthenticated access (optional authentication)
app.get(
  "/optional-auth",
  authenticateUser({ allowUnauthenticated: true }),
  (c) => {
    const user = c.get("user"); // Will be undefined if not authenticated
    return c.json({ user });
  },
);

// Require specific roles
app.get(
  "/admin-only",
  authenticateUser({ roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN] }),
  (c) => {
    return c.json({ message: "Admin content" });
  },
);

// Exclude specific roles (negative roles)
app.get(
  "/non-support",
  authenticateUser({ negRoles: [RoleEnum.SUPPORT] }),
  (c) => {
    return c.json({ message: "Available to all except support" });
  },
);

// Allow all authenticated users (any role)
app.get("/any-role", authenticateUser({ roles: [-1] }), (c) => {
  return c.json({ message: "Any authenticated user" });
});
```

## Environment Variables

Required environment variables for authentication:

```env
# JWT Configuration
JWT_SECRET=your-jwt-secret-key
JWT_EXPIRE_TIME=24h
TOKEN_EXPIRE_TIME=3600

# JWK Configuration
PUBLIC_JWK=your-public-jwk-key
PRIVATE_JWK=your-private-jwk-key

# Google OAuth Configuration
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=your-google-client-redirect-uri
```

## Dependencies

This package relies on:

- `@repo/shared` - Shared utilities and configurations
- `mongoose` - MongoDB object modeling
- `zod` - Runtime type validation
- `hono` - Web framework for route handling
- `@simplewebauthn/server` - WebAuthn/Passkey implementation
- `speakeasy` - TOTP implementation
- `googleapis` - Google OAuth integration
