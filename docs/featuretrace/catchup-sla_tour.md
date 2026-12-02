# FeatureTrace Tour: `catchup-sla`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:catchup-sla` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/catchup-sla.test.ts` |
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🏛 Domain Layer

**Step 1** — `lib/catchup-sla.ts`

> SLA chip for a catch-up package: completed / overdue / not started in 48 h / due soon / on time.

**Data flow:** tutor catch-ups page → catchupSla(package, now) → chip (global)

**Related files:**
- `lib/catchups.ts (due = session start + 7 days, SLA = start + 48 h)`
- `app/dashboard/tutor/catchups/page.tsx`

---

### 🧪 Test Layer

**Step 2** — `tests/api/catchup-sla.test.ts`

> The tutor catch-up list's SLA chip: completed, overdue, 48 h start SLA, due soon.

**Data flow:** tests → lib/catchup-sla.ts (global)

**Related files:**
- `lib/catchup-sla.ts`
- `app/dashboard/tutor/catchups/page.tsx`

---
