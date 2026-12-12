# FeatureTrace Tour: `same-origin`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:same-origin` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/aud-security-9-helpers.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `lib/same-origin.ts`

> AUD-security-9 (A-L9): API writes from another site are refused before any route runs.

**Data flow:** proxy.ts → crossSiteWrite(method, path, Origin, Host) → 403 (global)

**Related files:**
- `proxy.ts`

---

### 🧪 Test Layer

**Step 2** — `tests/api/aud-security-9-helpers.test.ts`

> AUD-security-9: the pure rules behind the Low validation fixes (links, origins, fee plans,

**Data flow:** isHttpUrl / crossSiteWrite / parseFeePlan / allowedCatchUpMoves / withdrawCheck / childDetail (global)

**Related files:**
- `lib/same-origin.ts, lib/finance/fee-plan.ts, lib/academic/route-helpers.ts, components/catchups/transitions.ts, lib/parent-session.ts`

---

**Step 3** — `tests/api/aud-security-9-routes.test.ts`

> AUD-security-9: the routes refuse the Low-severity bad inputs and record what they missed.

**Data flow:** route handlers with mocked Prisma (centre-scoped)

**Related files:**
- `tasks/archive/audit/AUD-security-9.md`

---
