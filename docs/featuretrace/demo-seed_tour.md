# FeatureTrace Tour: `demo-seed`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:demo-seed` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/demo-term-seed.test.ts (incl. WF-12: placement counts and "ready" follow the centre's 25-lesson rule), tests/api/booking-conflicts.test.ts (no tutor, student or room double bookings)`, `tests/api/e2e-guard.test.ts`, `tests/api/seed-assessor-work.test.ts`, `tests/api/seed-check.test.ts`, `tests/api/seed-guard.test.ts`, `tests/demo-seed.spec.ts, tests/api/seed-english-live.test.ts, tests/api/notifications-settle.test.ts` |
| Files in chain | 14 |

---

## Step-by-Step Walkthrough

### 🌱 Seed Layer

**Step 1** — `prisma/seed-assessor-work.ts`

> R2-11: work for the assessor (assessor@lms.com) after the term: scanned paper waiting (one past the

**Data flow:** prisma/seed.ts (after seedTimetable) → PaperWork (+ a small PDF under UPLOAD_DIR/paper), HomeworkAssignment,

**Related files:**
- `lib/marking/ownership.ts (markOwner: paper, tests and flagged items are the assessor's), lib/marking/load.ts,`
- `lib/marking/rubrics.ts, lib/tutoring/paper.ts (paperFilePath, uploadDir), prisma/seed-demo-term.ts`

---

**Step 2** — `prisma/seed-demo-extras.ts`

> Demo data that makes every designed screen reachable: one student per age band,

**Data flow:** prisma/seed.ts → seedAgeStudents / seedLiveSession (before plans are generated) → animateLiveSession,

**Related files:**
- `lib/tutoring/session-report*.ts, lib/tutoring/wrap-up-load.ts, lib/student-band.ts (studentTier), lib/tutoring/console.ts (studentState), lib/rewards/*`

---

**Step 3** — `prisma/seed-demo-term.ts`

> A realistic term for the demo centre: a weekly after-school timetable for both tutors

**Data flow:** prisma/seed.ts → seedTerm (before catch-ups and session plans are derived) → Session, StudentSessionEnrollment,

**Related files:**
- `prisma/seed-demo-extras.ts, lib/academic/timezone.ts`

---

**Step 4** — `prisma/seed-guard.ts`

> OPS-14: the seed deletes every row of ~50 tables, so it refuses when a real centre exists.

**Data flow:** center.findMany (slug, name, settings) → seedGuard → stop before any delete, or run (global: every centre)

**Related files:**
- `prisma/seed.ts, scripts/seed-check.ts`

---

### 📜 Script Layer

**Step 5** — `scripts/seed-check.ts`

> R2-13: `npm run seed:check`, a read-only check that the seeded demo does not contradict itself.

**Data flow:** DATABASE_URL (refused for lms_production unless SEED_CHECK_ALLOW_PROD=1) → findMany only → pure checks → report,

**Related files:**
- `prisma/seed.ts, prisma/seed-guard.ts, prisma/seed-demo-term.ts, prisma/seed-demo-extras.ts, lib/tutoring/plan.ts`

---

### 🧪 Test Layer

**Step 6** — `tests/api/demo-term-seed.test.ts`

> The demo term: a weekly after-school timetable in the centre's zone, past weeks completed, the next ones scheduled.

**Related files:**
- `prisma/seed-demo-term.ts`

---

**Step 7** — `tests/api/e2e-guard.test.ts`

> OPS-3: the Playwright guard refuses a database with a real (unmarked) centre.

**Data flow:** fixtures → tests/helpers/demo-guard.ts → refusal or null (global)

**Related files:**
- `prisma/seed-guard.ts, playwright.config.ts`

---

**Step 8** — `tests/api/seed-assessor-work.test.ts`

> R2-11: the assessor's seeded work: one scan past the SLA, a point on the turnaround chart every week,

**Data flow:** prisma/seed-assessor-work.ts with an in-memory db → counts; pure tables → markOwner / turnaroundSummary (centre-scoped)

**Related files:**
- `prisma/seed-assessor-work.ts, lib/marking/ownership.ts, lib/marking/turnaround.ts`

---

**Step 9** — `tests/api/seed-check.test.ts`

> R2-13: the pure checks behind `npm run seed:check`, on fixtures (never a database).

**Data flow:** fixtures → scripts/seed-check.ts checks → problems (global)

**Related files:**
- `scripts/seed-check.ts, prisma/seed-demo-term.ts, prisma/seed-skill-tutors.ts, lib/tutoring/plan.ts`

---

**Step 10** — `tests/api/seed-english-live.test.ts`

> A second live room: Teacher English (Daniel Wright) with three of his youngest students.

**Data flow:** tests → ENGLISH_LIVE · seedLiveSession(options) with a fake db (global)

---

**Step 11** — `tests/api/seed-guard.test.ts`

> OPS-14: the seed refuses to wipe a database that holds a real (unmarked) centre.

**Data flow:** fixtures → prisma/seed-guard.ts → refusal or null (global)

**Related files:**
- `prisma/seed-guard.ts, prisma/seed.ts, scripts/seed-check.ts`

---

**Step 12** — `tests/api/seed-released-report.test.ts`

> OPS-19: the seed leaves one released session report for parent1's child.

**Data flow:** fake db + mocked loadWrapUp → seedReleasedReport → saveReports (released) (centre-scoped)

**Related files:**
- `prisma/seed-demo-extras.ts, lib/tutoring/session-report.ts, lib/tutoring/session-report-db.ts`

---

**Step 13** — `tests/demo-seed.spec.ts`

> The demo data reaches the designed screens: a live room, one student per age band, tutor stars,

**Data flow:** seeded DB → login as demo accounts → live room, age-band homes, stars, parent card (centre-scoped)

**Related files:**
- `prisma/seed-demo-extras.ts, components/shell/nav-items.ts, lib/demo-accounts.ts`

---

**Step 14** — `tests/helpers/demo-guard.ts`

> OPS-3: Playwright refuses to run against a database that holds a real (unmarked) centre.

**Data flow:** center.findMany (slug, name, settings) → e2eRefusal → throw before any spec runs (global: every centre)

**Related files:**
- `prisma/seed-guard.ts, playwright.config.ts, scripts/seed-check.ts`

---
