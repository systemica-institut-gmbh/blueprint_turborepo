import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/rateLimiter/index.ts"],
  outDir: "dist",
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "es2022",
  bundle: false,
  splitting: false,
  external: [/@repo\/.+/, "hono", "hono-rate-limiter"],
});

