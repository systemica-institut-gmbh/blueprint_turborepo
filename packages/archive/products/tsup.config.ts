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
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  outDir: "dist",
  target: "esnext",
  external: [
    "mongoose",
    "hono",
    "hono-openapi",
    "zod",
    "uuid",
    "@repo/validation",
    "@repo/auth",
    "@repo/users",
    "@repo/configs",
    "@repo/shared",
    "@repo/plugins",
  ],
});

