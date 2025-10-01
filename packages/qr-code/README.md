## @repo/qr-code

QR code generation for the Blueprint Turborepo. Provides generic QR codes and
EPC (European Payments Council) payment QR codes with strong validation, size
limits, and Bun-first tooling.

## Structure

```
packages/qr-code/
├── __tests__/
│   ├── artifacts/                       # generated PNGs (git-ignored)
│   ├── generateQrCode.test.ts
│   └── generateEpcQrCode.test.ts
├── src/
│   ├── configs/qrCode.ts
│   ├── processors/
│   │   ├── generateQrCode.ts
│   │   └── generateEpcQrCode.ts
│   ├── schemas/epc.ts
│   ├── utils/getUtf8ByteLength.ts
│   └── index.ts
├── package.json
├── tsconfig.json
└── README.md
```

## Installation (within a workspace app)

```bash
bun install
```

## Public API

```ts
import {
  generateQrCodeProcessor,
  generateEpcQrCodeProcessor,
  type EpcQrCodePayload,
  type GenerateQRCodeOptions,
  CONFIG,
} from "@repo/qr-code";
```

### generateQrCodeProcessor

```ts
function generateQrCodeProcessor(
  text: string,
  options?: Partial<GenerateQRCodeOptions>,
): Promise<string>;
```

Example:

```ts
const dataUrl = await generateQrCodeProcessor("Hello World");
// => "data:image/png;base64,iVBORw0KGgo..."
```

### generateEpcQrCodeProcessor

```ts
function generateEpcQrCodeProcessor(
  payload: EpcQrCodePayload,
  options?: Partial<GenerateQRCodeOptions>,
): Promise<string>;
```

Example:

```ts
const payload: EpcQrCodePayload = {
  paymentAmount: 99.99,
  reference: "INV-2025-001",
  bic: "DEUTDEFF",
  creditorName: "Systemica Institut GmbH",
  iban: "DE89370400440532013000",
};

const epcQr = await generateEpcQrCodeProcessor(payload, {
  dotColor: "#000000",
  backgroundColor: "#ffffff",
  width: 300,
  margin: 4,
});
```

### Options and defaults

Defaults are defined in `src/configs/qrCode.ts`:

```ts
export const CONFIG = {
  cssVariables: {
    "--color-white": "#FFFFFF",
    "--color-primary": "#ea4343",
    "--color-dark-gray": "#0E0E0E",
  },
  qrCodeDefaults: {
    margin: 4,
    errorCorrectionLevel: "M" as const,
    width: 300,
    backgroundColor: "#ffffff00",
    dotColor: "#000000",
  },
  epcQrCodeDefaults: {
    version: "002" as const,
    maxPayloadBytes: 331,
  },
  limits: {
    maxTextBytes: 4096,
  },
} as const;
```

- `dotColor` defaults to black; `backgroundColor` defaults to transparent.
- You can pass CSS color variables directly using either `var(--token)` or
  `--token` for `dotColor`/`backgroundColor`. They resolve against
  `CONFIG.cssVariables`.

### EPC format & validation

- Service Tag: `BCD`, Version: `002`, Coding: `1`, Identification: `SCT`
- Fields: `BIC`, `Creditor Name`, `IBAN`, `EUR{amount}`, `Purpose`,
  `Remittance`, `Reference`
- Validation (Zod):
  - `paymentAmount`: 0.01 – 999,999,999.99 (two decimals)
  - `reference`: non-empty, max 140 chars
  - `bic`: 8–11 chars, uppercased
  - `creditorName`: max 70 chars
  - `iban`: validated (spaces tolerated, removed)
- Size limits: generic text ≤ 4096 bytes; EPC payload ≤ 331 bytes. Oversized
  inputs throw.

## Testing

```bash
bun test
```

Generated PNGs are written to `__tests__/artifacts/` (git-ignored).

## Linting

```bash
bun x eslint packages/qr-code/src
```

## Build

```bash
bun x turbo run build --filter=@repo/qr-code
```

## Notes

- Bun-first workflows: `bun install`, `bun test`, `bun x eslint`.
- Transparent background by default supports compositing.
- Errors are wrapped with `cause` for better diagnostics in apps.
