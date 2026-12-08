// @featuretrace:centre-time — Lint rule: no toLocaleString/DateString/TimeString without a timeZone outside lib/academic/timezone.ts.
// Layer: config
// Data flow: eslint (app/ components/ contexts/ lib/ types/) → no-restricted-syntax (global)
// Related: lib/academic/timezone.ts
//          tests/api/format-in-zone.test.ts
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
  {
    // WF-1: every date and time is centre time, day-first. Without a timeZone these methods use the server's zone
    // (UTC) in server components and the device's zone in client components. Use formatInZone() from
    // lib/academic/timezone.ts. Number formatting with options (toLocaleString("en-AU", { style: "currency" })) stays
    // allowed; toLocaleString() or toLocaleString("en-AU") is flagged because it may be a Date
    // (write new Intl.NumberFormat("en-AU").format(n) for plain numbers).
    files: ["**/*.ts", "**/*.tsx"],
    ignores: ["lib/academic/timezone.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.property.name=/^toLocale(Date|Time)String$/]:not(:has(Property[key.name='timeZone']))",
          message: "Dates show in the centre's zone: use formatInZone(value, timeZone, format) from lib/academic/timezone.ts.",
        },
        {
          // No arguments or a locale alone: a Date there has no zone, and the syntax can't tell it from a number.
          selector: "CallExpression[callee.property.name='toLocaleString'][arguments.length<2]",
          message: "Dates: use formatInZone() from lib/academic/timezone.ts. Numbers: new Intl.NumberFormat(\"en-AU\").format(n).",
        },
        {
          selector:
            "CallExpression[callee.property.name='toLocaleString']:has(Property[key.name=/^(dateStyle|timeStyle|weekday|year|month|day|hour|minute|second)$/]):not(:has(Property[key.name='timeZone']))",
          message: "Dates show in the centre's zone: use formatInZone(value, timeZone, format) from lib/academic/timezone.ts.",
        },
        {
          selector:
            "CallExpression[callee.property.name='toLocaleString'][callee.object.type='NewExpression'][callee.object.callee.name='Date']:not(:has(Property[key.name='timeZone']))",
          message: "Dates show in the centre's zone: use formatInZone(value, timeZone, format) from lib/academic/timezone.ts.",
        },
      ],
    },
  },
];

export default eslintConfig;
