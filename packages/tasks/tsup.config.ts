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
  target: "es2022",
  bundle: false,
  splitting: false,
  external: [
    "bullmq",
    "@repo/redis",
    "@bull-board/api",
    "@bull-board/hono",
    "hono",
  ],
});
