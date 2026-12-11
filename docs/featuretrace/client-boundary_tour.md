# FeatureTrace Tour: `client-boundary`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:client-boundary` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🧪 Test Layer

**Step 1** — `tests/api/client-boundary.test.ts`

> No client component may import server-only code (Prisma, auth, next/headers), even indirectly.

**Data flow:** every "use client" file → follow local imports (@/…, ./…) → fail if lib/prisma.ts, lib/auth.ts or next/headers is reached

---

### 📦 Uncategorised (add `Layer:` to improve this tour)

**Step 2** — `tests/api/client-boundary.test.ts`

> AUD-performance-1 (P-M1): nor may it reach the Skill Map data (~500 KB raw, ~156 KB gzip).

---
