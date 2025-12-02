# Turborepo Package Guideline

## TL;DR

- One public entry per package: `src/index.ts`.
- Precompile all libraries to `dist/` (ESM-only + `.d.ts`). This is the robust
  default.
- Use `tsup` for libraries (handles ESM/types in one command); optimized for Bun runtime.
- Turborepo builds libs before apps with `"dependsOn": ["^build"]`.
- If you really need "JIT" libs, keep them workspace-only and let the app's
  bundler transpile them—but prefer precompile for stability.
- Use catalog dependencies to centralize version management across the monorepo.

---

## Catalog Dependencies

The monorepo uses a **catalog** feature to centralize dependency versions across all packages. This ensures consistency and makes updates easier.

### How it works

In the root `package.json`, define commonly used dependencies with their versions:

```json
{
  "workspaces": {
    "packages": ["apps/*", "packages/*"],
    "catalog": {
      "typescript": "5.9.3",
      "zod": "^4.1.12",
      "rimraf": "^5",
      "tsup": "^8",
      "@types/bun": "latest",
      "hono": "^4.10.6",
      "hono-openapi": "^1.1.1",
      "mongoose": "^8.0.0",
      "hono-sessions": "^0.8.0"
    }
  }
}
```

### Using catalog in packages

In your package's `package.json`, reference catalog versions using `"catalog:"`:

```json
{
  "name": "@repo/my-package",
  "devDependencies": {
    "@types/bun": "catalog:",
    "rimraf": "catalog:",
    "tsup": "catalog:",
    "typescript": "catalog:"
  },
  "dependencies": {
    "zod": "catalog:"
  },
  "peerDependencies": {
    "hono": "catalog:",
    "mongoose": "catalog:"
  }
}
```

### Benefits

- **Single source of truth**: Update a dependency version in one place
- **Consistency**: All packages use the same version
- **Less conflicts**: Reduces dependency resolution issues
- **Easier maintenance**: No need to update multiple package.json files

### When to use catalog

- ✅ Common dev dependencies (`typescript`, `tsup`, `rimraf`, `@types/bun`)
- ✅ Shared runtime dependencies (`zod`, `hono`, `mongoose`)
- ✅ Peer dependencies that should match across packages
- ❌ Package-specific dependencies with unique version requirements
- ❌ Workspace dependencies (use `"workspace:*"` instead)

### Example: Complete package.json with catalog

```json
{
  "name": "@repo/example",
  "type": "module",
  "private": true,
  "sideEffects": false,
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  },
  "main": "./dist/index.js",
  "module": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "files": ["dist"],
  "scripts": {
    "clean": "rimraf dist",
    "build": "tsup",
    "test": "bun test",
    "test:all": "bun test",
    "fix:all": "prettier -w . && eslint src __tests__ --fix",
    "ci:format": "prettier -c .",
    "ci:typecheck": "tsc --noEmit",
    "ci:lint": "eslint src __tests__"
  },
  "dependencies": {
    "@repo/utils": "workspace:*",
    "zod": "catalog:"
  },
  "devDependencies": {
    "@types/bun": "catalog:",
    "rimraf": "catalog:",
    "tsup": "catalog:",
    "typescript": "catalog:"
  },
  "peerDependencies": {
    "hono": "catalog:",
    "mongoose": "catalog:"
  }
}
```

---

## Two build modes

### Mode A (recommended): precompiled libraries

Use this for packages you might publish to GitLab or reuse across apps.

package.json

```json
{
  "name": "@repo/pdfs",
  "type": "module",
  "sideEffects": false,
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  },
  "main": "./dist/index.js",
  "module": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "files": ["dist"],
  "scripts": {
    "clean": "rimraf dist",
    "build": "tsup",
    "test": "bun test",
    "test:all": "bun test",
    "fix:all": "prettier -w . && eslint src __tests__ --fix",
    "ci:format": "prettier -c .",
    "ci:typecheck": "tsc --noEmit",
    "ci:lint": "eslint src __tests__"
  },
  "devDependencies": {
    "rimraf": "catalog:",
    "tsup": "catalog:",
    "typescript": "catalog:"
  },
  "publishConfig": {
    "registry": "https://gitlab.com/api/v4/packages/npm/"
  }
}
```

tsconfig.json (library)

```json
{
  "extends": "@repo/typescript-config/base.json",
  "compilerOptions": {
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "verbatimModuleSyntax": true,
    "strict": true,
    "skipLibCheck": true,
    "noUncheckedIndexedAccess": true,
    "rootDir": "src",
    "outDir": "dist"
  },
  "include": ["src"]
}
```

tsup.config.ts (library)

```ts
// tsup.config.ts
import { defineConfig } from "tsup";

const entry = [
  "src/**/*.ts",
  "src/**/*.tsx",
  "!src/**/__tests__/**",
  "!src/**/*.test.ts",
  "!src/**/*.test.tsx",
  "!src/**/*.spec.ts",
  "!src/**/*.spec.tsx",
];

export default defineConfig({
  entry,
  outDir: "dist",
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "es2022",
  bundle: false,
  splitting: false,
  external: [/@repo\/.+/],
});
```

> **Why globs?** With `bundle: false`, Tsup only emits the files you list as entry points. The globbed `entry` array guarantees every runtime module under `src/` is compiled to `dist/`, while tests stay excluded.

### Handling Static Assets

Tsup compiles code but does not copy static files (HTML, CSS, JSON) to `dist/` by default. If your package ships templates or assets, use the `onSuccess` hook to copy them manually.

```ts
import { defineConfig } from "tsup";
import fs from "fs/promises";

// ... standard glob config ...

export default defineConfig({
  // ... other config ...
  onSuccess: async () => {
    // Copy templates directory recursively
    await fs.cp("src/templates", "dist/templates", { recursive: true });
    console.log("[package] Copied assets to dist/");
  },
});
```

turbo.json (root, don't update unless changes are required)

```json
{
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**"]
    },
    "dev": {
      "persistent": true
    },
    "lint": {},
    "test": {}
  }
}
```

This gives you:

- ESM-only builds (optimized for Bun runtime).
- Type declarations emitted automatically.
- Turborepo caches `dist/**` and only rebuilds when inputs change.
- Quality checks (`ci:qa`) run automatically before build.

## GitLab publish flow (private registry)

- set an `.npmrc` in CI with the registry and auth token
- publish only from main or tags

`.gitlab-ci.yml` (minimal, don't update unless changes are required)

```yaml
image: oven/bun:1

stages: [build, publish]

cache:
  key: ${CI_COMMIT_REF_SLUG}
  paths:
    - node_modules/
    - .turbo/

before_script:
  - bun --version
  - bun install --frozen-lockfile

build:
  stage: build
  script:
    - bunx turbo run build
  artifacts:
    paths:
      - packages/**/dist

publish:
  stage: publish
  rules:
    - if: "$CI_COMMIT_TAG" # publish on tags
  script:
    - echo "//gitlab.com/api/v4/packages/npm/:_authToken=${NPM_TOKEN}" > .npmrc
    - bunx turbo run build
    - bunx changeset publish || npm publish --workspaces --access restricted
```

Tip: use Changesets for versioning/releases; it integrates cleanly with
Turborepo.

---

Why tsup here

- Fewer moving parts: one command yields ESM, CJS, and `.d.ts`.
- Works under Bun or Node runners.
- Easy to mark externals (e.g., `--external zod,qrcode`) if you don’t want them
  bundled.

---

## Usage

### Precompiled Packages

After creating a new package, you can use the following commands to build and
run the package:

```bash
bun install
bunx turbo run build --filter=@repo/pdfs
```

Then, go to the app or package and update the package.json to use the new
package:

```json
{
  "dependencies": {
    "@repo/pdfs": "workspace:*"
  }
}
```

### JIT Packages

If you want to use a package that is not precompiled, you can simply update the
tsconfig.json to use the new package:

```json
{
  "paths": {
    "@repo/pdfs": ["../pdfs/src/index.ts"]
  }
}
```

---

## Turborepo conventions checklist

- Single public entry per package: `src/index.ts`.
- Don't put logic in root `index.ts`—only re-exports.
- In `turbo.json`, `build` outputs `dist/**` and depends on `^build`.
- Libraries: Mode A. Apps: build normally; they consume `dist`.
- If a package truly must be JIT: Mode B and keep it private.
- Add `"sideEffects": false` to tree-shake.
- If you ever need subpath exports later, add explicit entries under `"exports"`
  rather than more barrels.
- Use `"catalog:"` for common dependencies defined in root `package.json`.
- Use `"workspace:*"` for internal monorepo packages (e.g., `@repo/utils`).
- Keep catalog updated with commonly used dependencies to maintain version consistency.
