import { defineConfig } from "tsup";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/routes/users.ts",
    "src/models/user.ts",
    "src/models/userDetails.ts",
  ],
  outDir: "dist",
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "es2022",
  bundle: false,
  splitting: false,
  external: [/@repo\/.+/, "mongoose"],
});
