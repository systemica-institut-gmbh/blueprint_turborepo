# `@repo/eslint-config`

ESLint configurations optimized for Bun runtime, Hono framework, and Next.js.

## Configurations

- **`base`**: Base config with Bun globals, TypeScript, and Hono/web API support
- **`next-js`**: Next.js-specific config (extends base)
- **`react-internal`**: React-specific config (extends base)

## Usage

```js
// eslint.config.js
import { config as base } from "@repo/eslint-config/base";

export default [...base];
```
