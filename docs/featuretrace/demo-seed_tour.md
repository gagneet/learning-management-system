# FeatureTrace Tour: `demo-seed`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:demo-seed` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/demo-seed.spec.ts` |
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🌱 Seed Layer

**Step 1** — `prisma/seed-demo-extras.ts`

> Demo data that makes every designed screen reachable: one student per age band,

**Data flow:** prisma/seed.ts → seedAgeStudents / seedLiveSession (before plans are generated) → animateLiveSession,

**Related files:**
- `lib/student-band.ts (studentTier), lib/tutoring/console.ts (studentState), lib/rewards/*`

---

### 🧪 Test Layer

**Step 2** — `tests/demo-seed.spec.ts`

> The demo data reaches the designed screens: a live room, one student per age band, tutor stars,

**Data flow:** seeded DB → login as demo accounts → live room, age-band homes, stars, parent card (centre-scoped)

**Related files:**
- `prisma/seed-demo-extras.ts, components/shell/nav-items.ts, lib/demo-accounts.ts`

---
