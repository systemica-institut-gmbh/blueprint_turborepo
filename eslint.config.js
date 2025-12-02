import { config as base } from "@repo/eslint-config/base";

export default [
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/build/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/coverage/**",
      "apps/*/infra/**",
      "docs/**",
    ],
  },
  ...base,
  {
    files: ["packages/**"],
    rules: {
      "turbo/no-undeclared-env-vars": "off",
    },
  },
];
