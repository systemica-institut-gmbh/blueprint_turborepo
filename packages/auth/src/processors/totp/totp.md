# TOTP Processor Documentation

## Overview

The TOTP (Time-based One-Time Password) processor is a utility for generating
and validating secure time-based one-time passwords. It is designed to simplify
two-factor authentication (2FA) setups by providing TOTP secrets, QR code
generation, and token validation. This processor integrates with
[`speakeasy`](https://www.npmjs.com/package/speakeasy) for TOTP functionality
and uses a QR code processor for enhanced user usability.

The implementation follows a modular structure with a main processor and
subprocessors for specific tasks like secret generation, QR code creation, and
validation.

## Features

### 1. Generate TOTP Secret

- Creates a unique secret for each user.
- Encodes the secret in formats like ASCII, Base32, and OTP Auth URL, compatible
  with TOTP apps such as Google Authenticator.

### 2. Generate QR Code

- Converts the TOTP secret into a scannable QR code for easier user setup.
- Allows customization of the QR code, such as size and error correction levels.

### 3. Validate TOTP

- Verifies user-provided TOTP tokens against the secret.
- Supports a configurable time window for validation.

## Modules and Subprocessors

**Main Processor:** `generateTotpProcessor`

The main entry point for TOTP operations. It provides two primary methods:

**1. generateTotp**

- **Description:** Generates a TOTP secret and a corresponding QR code.
- **Parameters:**
  - `email` (string, required): The user's email address.
  - `config` (Partial<ITotpConfig>, optional): Custom configurations for TOTP
    secret generation (e.g., length, issuer).
  - `qrCodeOptions` (QRCodeToDataURLOptions, optional): QR code generation
    options (e.g., image dimensions, error correction levels).
- **Returns:**
  - An object containing:
    - `secret`: Base32-encoded TOTP secret.
    - `imageUrl`: Base64-encoded QR code image URL.

**2. validateTotp**

- **Description:** Validates a user-provided TOTP token.

- **Parameters:**
  - `params` (Partial<ITotpValidation>, required): Contains the secret, token,
    and optional configuration (e.g., encoding, window).

- **Returns:**
  - A boolean indicating whether the token is valid.

## Subprocessors

**1. generateTotpSecretProcessor**

- **Purpose:** Generates a TOTP secret and OTPAuth URL.
- **Implementation Details:**
  - Combines default configurations with user-provided ones.
  - Generates the secret using `speakeasy.generateSecret`.
  - Constructs an `otpAuthUrl` for TOTP app compatibility.
- **Output:**
  - An object containing:
    - `ascii`: ASCII-encoded secret.
    - `base32`: Base32-encoded secret.
    - `otpAuthUrl`: OTPAuth URL used to configure TOTP apps.

**2. generateTotpQrCodeProcessor**

- **Purpose:** Converts the `otpAuthUrl` into a QR code image.
- **Implementation Details:**
  - Delegates QR code creation to `generateBasicQrCodeProcessor`.
  - Throws an error if the `otpAuthUrl` is invalid.
- **Output:**
  - A base64-encoded string representing the QR code image.

**3. validateTotpProcessor**

- **Purpose:** Validates a TOTP token against the secret.
- **Implementation Details:**
  - Uses `speakeasy.totp.verify` for validation.
  - Configures optional parameters like encoding and time window for
    flexibility.
- **Output:**
  - A boolean indicating whether the token is valid.

## Integration with QR Code Processor

The QR code processor simplifies the setup process by generating QR codes that
users can scan with their TOTP apps.

### Workflow

**1. TOTP Secret Generation:**

- The `generateTotpSecretProcessor` creates an `otpAuthUrl`.
- This URL encodes the secret, label (email), and issuer into a format
  compatible with TOTP apps.

**2. QR Code Generation:**

- The `generateTotpQrCodeProcessor` passes the `otpAuthUrl` to
  `generateBasicQrCodeProcessor`.
- The `generateBasicQrCodeProcessor` creates a scannable QR code image from the
  URL.

**2. Integration in generateTotp:**

- Combines secret generation and QR code creation..
- Returns the base32 secret and QR code image for client consumption.

## Client Usage

### 1. Generating TOTP

The client calls `generateTotp` to retrieve a TOTP secret and QR code.

**Example:**

```typescript
import { generateTotpProcessor } from "./processors/totp";

const email = "user@example.com";
const totpResponse = await generateTotpProcessor.generateTotp(email);

console.log("TOTP Secret:", totpResponse.secret);
console.log("QR Code Image URL:", totpResponse.imageUrl);
```

## 2. Validating TOTP

The client calls `validateTotp` to verify a TOTP token.

**Example:**

```typescript
import { generateTotpProcessor } from "./processors/totp";

const isValid = generateTotpProcessor.validateTotp({
  secret: "BASE32_SECRET_HERE",
  token: "USER_TOKEN_HERE",
});

console.log("Is Token Valid?", isValid);
```

## Conclusion

The TOTP processor is a simple and reliable way to implement time-based one-time
password (TOTP) authentication. It handles everything from generating secure
secrets to creating QR codes and validating tokens, making it easy to set up and
use. By working with the QR code processor, it ensures a smooth experience for
users while maintaining strong security. Its modular design allows it to be
flexible and scalable for different needs. This processor is well-suited for use
in real-world applications and can be improved further as needed.
