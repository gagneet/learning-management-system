import nextConfig from "eslint-config-next";

/** @type {import('eslint').Linter.Config[]} */
const eslintConfig = [
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "backups/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  ...nextConfig,
  {
    // Strict typing: every value has a real type. Existing `any`s are warnings to fix when
    // a file is touched; new tutoring-core code (lib/tutoring, components/tutoring) must be clean.
    files: ["**/*.ts", "**/*.tsx"],
    rules: { "@typescript-eslint/no-explicit-any": "warn" },
  },
  {
    files: ["lib/tutoring/**", "components/tutoring/**", "app/**/tutoring/**", "tests/**/tutoring*"],
    rules: { "@typescript-eslint/no-explicit-any": "error" },
  },
];

export default eslintConfig;
