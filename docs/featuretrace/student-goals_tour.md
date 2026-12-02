# FeatureTrace Tour: `student-goals`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:student-goals` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/goal-filters.test.ts` |
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🏛 Domain Layer

**Step 1** — `lib/goal-filters.ts`

> Parse the goals list's ?isAchieved filter: only "true" / "false" filter; anything else lists all.

**Related files:**
- `app/api/v1/student-goals/route.ts`

---

### 🧪 Test Layer

**Step 2** — `tests/api/goal-filters.test.ts`

> The goals list's ?isAchieved filter only accepts "true" or "false" (review on #91).

**Related files:**
- `lib/goal-filters.ts, app/api/v1/student-goals/route.ts`

---
