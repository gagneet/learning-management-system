# FeatureTrace Tour: `fee-plans`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:fee-plans` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/aud-security-9-helpers.test.ts, tests/api/aud-security-9-routes.test.ts`, `tests/api/aud-security-9-routes.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/api/finance/fee-plans/[id]/route.ts`

> AUD-security-9 (A-L4, A-L5): fee plans are checked by parseFeePlan and archived, never deleted.

**Data flow:** body → parseFeePlan → feePlanIdsInCentre → FeePlan → AuditEvent (centre-scoped)

**Related files:**
- `lib/finance/fee-plan.ts`
- `app/api/finance/_lib/shared.ts`

---

**Step 2** — `app/api/finance/fee-plans/route.ts`

> AUD-security-9 (A-L4, A-L5): fee plans are checked by parseFeePlan and archived, never deleted.

**Data flow:** body → parseFeePlan → feePlanIdsInCentre → FeePlan → AuditEvent (centre-scoped)

**Related files:**
- `lib/finance/fee-plan.ts`
- `app/api/finance/_lib/shared.ts`

---

### 🏛 Domain Layer

**Step 3** — `lib/finance/fee-plan.ts`

> AUD-security-9 (A-L4): what a fee plan create or edit may contain.

**Data flow:** POST/PUT /api/finance/fee-plans → parseFeePlan → FeePlan (centre-scoped)

**Related files:**
- `app/api/finance/fee-plans/route.ts`
- `app/api/finance/fee-plans/[id]/route.ts`
- `app/api/finance/_lib/shared.ts (feePlanIdsInCentre)`

---
