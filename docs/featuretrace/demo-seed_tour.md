# FeatureTrace Tour: `demo-seed`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:demo-seed` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/demo-term-seed.test.ts (incl. WF-12: placement counts and "ready" follow the centre's 25-lesson rule), tests/api/booking-conflicts.test.ts (no tutor, student or room double bookings)`, `tests/demo-seed.spec.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🌱 Seed Layer

**Step 1** — `prisma/seed-demo-extras.ts`

> Demo data that makes every designed screen reachable: one student per age band,

**Data flow:** prisma/seed.ts → seedAgeStudents / seedLiveSession (before plans are generated) → animateLiveSession,

**Related files:**
- `lib/student-band.ts (studentTier), lib/tutoring/console.ts (studentState), lib/rewards/*`

---

**Step 2** — `prisma/seed-demo-term.ts`

> A realistic term for the demo centre: a weekly after-school timetable for both tutors

**Data flow:** prisma/seed.ts → seedTerm (before catch-ups and session plans are derived) → Session, StudentSessionEnrollment,

**Related files:**
- `prisma/seed-demo-extras.ts, lib/academic/timezone.ts`

---

### 🧪 Test Layer

**Step 3** — `tests/api/demo-term-seed.test.ts`

> The demo term: a weekly after-school timetable in the centre's zone, past weeks completed, the next ones scheduled.

**Related files:**
- `prisma/seed-demo-term.ts`

---

**Step 4** — `tests/demo-seed.spec.ts`

> The demo data reaches the designed screens: a live room, one student per age band, tutor stars,

**Data flow:** seeded DB → login as demo accounts → live room, age-band homes, stars, parent card (centre-scoped)

**Related files:**
- `prisma/seed-demo-extras.ts, components/shell/nav-items.ts, lib/demo-accounts.ts`

---
