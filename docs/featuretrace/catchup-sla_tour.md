# FeatureTrace Tour: `catchup-sla`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:catchup-sla` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/catchup-sla.test.ts, tests/api/overdue-catchups-job.test.ts`, `tests/api/overdue-catchups-job.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🏛 Domain Layer

**Step 1** — `lib/catchup-sla.ts`

> SLA chip for a catch-up package: completed / overdue (by the centre's calendar day) / not started in 48 h / due soon / on time.

**Data flow:** tutor catch-ups page → catchupSla(package, now, centre zone) → chip (global)

**Related files:**
- `lib/catchups.ts (due = session start + 7 days, SLA = start + 48 h)`
- `app/dashboard/tutor/catchups/page.tsx`
- `scripts/updateOverdueCatchups.ts (the nightly OVERDUE mark, same day rule)`

---

### 📜 Script Layer

**Step 2** — `scripts/updateOverdueCatchups.ts`

> Nightly job: open catch-ups whose due day has passed in their centre's timezone → OVERDUE.

**Data flow:** cron → updateOverdueCatchups() → per centre: CatchUpPackage due before today's midnight (centre zone) → OVERDUE (global: every centre)

**Related files:**
- `lib/catchup-sla.ts (the chip uses the same day rule)`

---

### 🧪 Test Layer

**Step 3** — `tests/api/catchup-sla.test.ts`

> The tutor catch-up list's SLA chip: completed, overdue (by the centre's calendar day), 48 h start SLA, due soon.

**Data flow:** tests → lib/catchup-sla.ts (global)

**Related files:**
- `lib/catchup-sla.ts`
- `app/dashboard/tutor/catchups/page.tsx`

---

**Step 4** — `tests/api/overdue-catchups-job.test.ts`

> Nightly job: a catch-up turns OVERDUE once its due day has passed in its centre's timezone, not during it.

**Data flow:** tests → scripts/updateOverdueCatchups.ts (global: every centre, each in its own timezone)

**Related files:**
- `scripts/updateOverdueCatchups.ts`
- `lib/catchup-sla.ts`

---
