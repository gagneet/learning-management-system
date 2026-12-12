# FeatureTrace Tour: `centre-time`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:centre-time` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 13 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/catchups/CatchUpDetail.tsx`

> Catch-up detail: missed, due, follow-up and completed times on the package's centre clock.

**Data flow:** app/dashboard/tutor/catchups/[id]/page.tsx (centreTimezone(pkg.centreId)) → CatchUpDetail → formatInZone (centre-scoped)

**Related files:**
- `lib/academic/timezone.ts`
- `app/dashboard/tutor/catchups/[id]/page.tsx`

---

### 🧪 Test Layer

**Step 2** — `tests/api/age.test.ts`

> AUD-simplify-5: one age rule. Whole years by the exact birthday, with "today" in the centre's

**Related files:**
- `lib/profile-rules.ts (ageInYears, decimalAge), lib/academic/timezone.ts (dayKeyInZone)`

---

**Step 3** — `tests/api/centre-time-render.test.ts`

> WF-1: screens that took the centre's zone as a prop show the centre's calendar day and clock.

**Data flow:** tests → CatchUpDetail · AttemptReview · PaperMarkForm · ConsentSettings (renderToStaticMarkup) (centre-scoped)

**Related files:**
- `components/catchups/CatchUpDetail.tsx`
- `components/exercises/AttemptReview.tsx`
- `components/tutoring/PaperMarkForm.tsx`
- `components/tutoring/ConsentSettings.tsx`
- `tasks/archive/workflow/WF-1-centre-time-everywhere.md`

---

**Step 4** — `tests/api/consistency.test.ts`

> R2-14: one date/time format, one name per figure, and quiet after sign-out.

**Data flow:** tests → formatInZone · clock/whenLabel · pollNotifications · classSubjectGap · METRIC_HINT · source scans (global)

---

**Step 5** — `tests/api/format-in-zone.test.ts`

> Dates and times are shown in the centre's timezone and Australian format, whatever the server or browser zone is.

**Data flow:** tests → lib/academic/timezone.ts (formatInZone) (global)

**Related files:**
- `lib/academic/timezone.ts`
- `tasks/archive/workflow/WF-1-centre-time-everywhere.md`

---

**Step 6** — `tests/centre-time.spec.ts`

> E2E (WF-1): one session shows the same start time on the register, the student's session page and

**Data flow:** seeded LIVE session (teacher@lms.com) → register header · /dashboard/student/session/[id] · /dashboard/student/sessions (centre-scoped)

**Related files:**
- `lib/academic/timezone.ts (formatInZone)`
- `app/dashboard/tutor/attendance/[sessionId]/page.tsx`
- `components/tutoring/StudentWorkspace.tsx`
- `app/dashboard/student/sessions/page.tsx`
- `tasks/archive/workflow/WF-1-centre-time-everywhere.md`

---

### 📦 Uncategorised (add `Layer:` to improve this tour)

**Step 7** — `app/dashboard/supervisor/governance/audit/page.tsx`

> Audit rows stamped in the centre zone; From/To are the centre's calendar days (dayRange), not UTC days.

---

**Step 8** — `components/exercises/AttemptReview.tsx`

> Hand-in times on the centre's clock (timeZone prop from the marking pages).

---

**Step 9** — `components/tutoring/ConsentSettings.tsx`

> "Allowed since" on the centre's calendar (timeZone prop from the permissions page).

---

**Step 10** — `components/tutoring/PaperMarkForm.tsx`

> Upload time on the centre's clock (ConsoleSession.timeZone).

---

**Step 11** — `lib/academic/timezone.ts`

> Pure timezone helpers (no Prisma, no Next server imports) so client components can use them.

---

**Step 12** — `lib/list-specs.ts`

> dayRange: From/To filters as the centre's midnight-to-midnight (transactions, audit log).

---

**Step 13** — `lib/marking/tutor-load.ts`

> Homework due dates in the centre zone; returns the zone for the queue's hand-in times.

---
