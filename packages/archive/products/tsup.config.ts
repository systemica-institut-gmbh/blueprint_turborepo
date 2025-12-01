import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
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

