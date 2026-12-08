// @featuretrace:app-version — The application's version, from package.json at build time (next.config.ts env).
// Layer: config
// Data flow: package.json → next.config.ts env NEXT_PUBLIC_APP_VERSION → APP_VERSION → Footer, /api/health (global)
// Related: next.config.ts, components/Footer.tsx, app/api/health/route.ts
// Tests: tests/api/app-version.test.ts
/** "2.0.0" in a build; "dev" where next.config.ts didn't run (tests, scripts). */
export const APP_VERSION: string = process.env.NEXT_PUBLIC_APP_VERSION || "dev";
