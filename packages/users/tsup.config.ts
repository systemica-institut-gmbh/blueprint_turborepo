import { defineConfig } from "tsup";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/routes/users.ts",
    "src/interfaces/decoded.ts",
    "src/models/user.ts",
    "src/models/userDetails.ts",
    "src/services/user.ts",
    "src/schemas/user.ts",
  ],
  outDir: "dist",
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  target: "es2022",
  bundle: false,
  splitting: false,
  external: [/@repo\/.+/, "mongoose"],
});
