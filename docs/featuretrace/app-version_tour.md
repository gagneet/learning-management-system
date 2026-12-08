# FeatureTrace Tour: `app-version`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:app-version` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/app-version.test.ts` |
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🔧 Config Layer

**Step 1** — `lib/version.ts`

> The application's version, from package.json at build time (next.config.ts env).

**Data flow:** package.json → next.config.ts env NEXT_PUBLIC_APP_VERSION → APP_VERSION → Footer, /api/health (global)

**Related files:**
- `next.config.ts, components/Footer.tsx, app/api/health/route.ts`

---

### 🧪 Test Layer

**Step 2** — `tests/api/app-version.test.ts`

> The version people see (footers, /api/health) is package.json's, set at build time.

**Data flow:** package.json → next.config.ts env NEXT_PUBLIC_APP_VERSION → lib/version.ts → Footer, /api/health (global)

**Related files:**
- `next.config.ts, lib/version.ts, components/Footer.tsx, app/api/health/route.ts`

---
