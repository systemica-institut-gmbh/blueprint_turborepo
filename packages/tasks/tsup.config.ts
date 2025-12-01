import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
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
