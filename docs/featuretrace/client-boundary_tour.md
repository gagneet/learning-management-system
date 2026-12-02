# FeatureTrace Tour: `client-boundary`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:client-boundary` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 1 |

---

## Step-by-Step Walkthrough

### 🧪 Test Layer

**Step 1** — `tests/api/client-boundary.test.ts`

> No client component may import server-only code (Prisma, auth, next/headers), even indirectly.

**Data flow:** every "use client" file → follow local imports (@/…, ./…) → fail if lib/prisma.ts, lib/auth.ts or next/headers is reached

---
