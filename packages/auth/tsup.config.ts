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
  external: [/@repo\/.+/, "mongoose", "bcryptjs", "speakeasy"],
});
