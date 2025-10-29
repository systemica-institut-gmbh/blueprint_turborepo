import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  outDir: "dist",
  target: "node18",
  external: [
    "bullmq",
    "zod",
    "@repo/redis",
    "@repo/auth",
    "@bull-board/api",
    "@bull-board/hono",
    "@hono/node-server",
    "hono",
  ],
});
