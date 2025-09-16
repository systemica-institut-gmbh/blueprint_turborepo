## @repo/qr-code

QR code generation package for the Blueprint Turborepo application. Provides standard QR codes and EPC (European Payments
Council) compliant payment QR codes, with production-grade structure and Bun-first tooling.

## Structure

```
packages/qr-code/
├── __tests__/
│   ├── artifacts/                       # generated PNGs (git-ignored)
│   ├── generateBasicQrCode.test.ts
│   └── generateEpcQrCode.test.ts
├── src/
│   ├── constants/
│   │   └── defaultOptions.ts
│   ├── interfaces/
│   │   └── options.ts
│   ├── processors/
│   │   ├── generateBasicQrCode.ts
│   │   └── generateEpcQrCode.ts
│   ├── schemas/
│   │   └── epc.ts
│   └── index.ts
├── .gitignore
├── index.ts                              # re-exports from src
├── package.json
├── tsconfig.json
└── README.md
```

## Installation (from an app)

This is a workspace package. To use it inside an app (e.g., `apps/sample/api`):

```bash
cd apps/sample/api
bun install
```

Then import from the package root in your app code:

```ts
import { generateBasicQrCodeProcessor } from "@repo/qr-code";
```

## Public API

### generateBasicQrCodeProcessor

Signature:

```ts
function generateBasicQrCodeProcessor(text: string, options: GenerateQrCodeOptions): Promise<string>;
```

Example:

```ts
import { generateBasicQrCodeProcessor } from "@repo/qr-code";

const dataUrl = await generateBasicQrCodeProcessor("Hello World", {
  dotColor: "#000000",
  backgroundColor: "#ffffff", // optional (default is transparent)
  width: 256,
  margin: 2,
});
// => "data:image/png;base64,iVBORw0KGgo..."
```

### generateEpcQrCodeProcessor

Signature:

```ts
function generateEpcQrCodeProcessor(payload: ValidateEpcQrCodePayload, options: GenerateQrCodeOptions): Promise<string>;
```

Example:

```ts
import { generateEpcQrCodeProcessor, type ValidateEpcQrCodePayload } from "@repo/qr-code";

const paymentData: ValidateEpcQrCodePayload = {
  paymentAmount: 99.99,
  reference: "INV-2025-001",
  bic: "DEUTDEFF",
  creditorName: "Systemica Institut GmbH",
  iban: "DE89370400440532013000",
};

const epcQr = await generateEpcQrCodeProcessor(paymentData, {
  dotColor: "#000000",
  backgroundColor: "#ffffff", // optional
  width: 300,
  margin: 4,
});
```

### Types

- `GenerateQrCodeOptions` from `src/interfaces/options.ts`
- `ValidateEpcQrCodePayload` from `src/schemas/epc.ts`

## Options and defaults

Default options are defined in `src/constants/defaultOptions.ts`:

```ts
export const defaultQrCodeOptions = {
  margin: 4,
  errorCorrectionLevel: "M" as const,
  width: 300,
  // Transparent by default to support compositing on any background
  backgroundColor: "#ffffff00",
};
```

- You must provide `dotColor` when generating QR codes.
- You may provide `backgroundColor` to override the default transparency.

## EPC QR Code Format and Validation

- Service Tag: `BCD`
- Version: `002`
- Coding: `1`
- Identification: `SCT`
- Data fields: `BIC`, `Creditor Name`, `IBAN`, `EUR{amount}`, `Purpose`, `Remittance`, `Reference`

Validation highlights (enforced via Zod in `src/schemas/epc.ts`):

- `paymentAmount`: 0.01 – 999,999,999.99; rounded to 2 decimals
- `reference`: non-empty, max 140 chars
- `bic`: 8–11 chars, uppercased
- `creditorName`: max 70 chars
- `iban`: validated and converted to electronic format (spaces removed)
- Payload size limit: 331 bytes (UTF-8) for the entire EPC payload; requests exceeding this throw an error

## Testing and Artifacts

- Tests are written using `bun:test` and live under `__tests__/`.
- Successful QR generations in tests are saved as PNGs to `__tests__/artifacts/`.
- The `__tests__/artifacts/` folder is git-ignored in `packages/qr-code/.gitignore`.

Run tests for this package:

```bash
# from the package directory
bun test
```

## Linting

- ESLint is configured at the monorepo root and extended in packages.
- To lint this package from the repo root:

```bash
bun x eslint packages/qr-code/src
```

## Exports map

This package exposes the following in `package.json`:

```json
{
  "exports": {
    ".": "./src/index.ts",
    "./processors": "./src/processors/generateBasicQrCode.ts",
    "./processors/epc": "./src/processors/generateEpcQrCode.ts",
    "./schemas": "./src/schemas/epc.ts",
    "./constants": "./src/constants/defaultOptions.ts",
    "./interfaces": "./src/interfaces/options.ts"
  }
}
```

Prefer importing from the root (`@repo/qr-code`). The subpath exports are provided for fine-grained imports if needed.

## Notes

- Use Bun commands: `bun install`, `bun test`, `bun x eslint`.
- Transparent background by default enables compositing QR codes over arbitrary backgrounds.
- EPC payloads are strictly validated; oversized payloads throw with a clear error indicating the size.
