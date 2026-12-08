# FeatureTrace Tour: `session-wrap-up`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:session-wrap-up` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `SessionOutcome`, `StudentSessionEnrollment` |
| Test files | `tests/api/session-wrap-up.test.ts`, `tests/api/todays-sessions.test.ts` |
| Files in chain | 12 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/attendance/[sessionId]/WrapUpFields.tsx`

> Per-student wrap-up fields under the register row: what they did per lesson, the outcome (suggested), a note for the family.

**Data flow:** loadWrapUp (page) → these fields → AttendanceMarkingClient → POST /api/academic/sessions/[sessionId]/wrap-up (centre-scoped)

**Related files:**
- `app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx`
- `lib/tutoring/wrap-up.ts`

---

**Step 2** — `components/tutoring/EarlierWrapUps.tsx`

> Wrap-ups skipped on earlier days, listed on Today's Sessions and Today in the centre until they expire.

**Data flow:** loadEarlierWrapUps (page) → this card → the session's wrap-up page (centre-scoped)

**Related files:**
- `lib/tutoring/run-sheet-load.ts, app/dashboard/tutor/my-day/page.tsx, app/dashboard/supervisor/today/page.tsx`

---

### 🔌 Router Layer

**Step 3** — `app/api/academic/sessions/[sessionId]/wrap-up/route.ts`

> Save the wrap-up for students whose part of the session has ended: outcome per lesson, a note for the family.

**Data flow:** wrap-up page → POST /api/academic/sessions/[sessionId]/wrap-up → SessionOutcome (replaced) + StudentSessionEnrollment.wrapUpAt/familyNote (centre-scoped)

**Related files:**
- `lib/tutoring/wrap-up.ts`
- `lib/tutoring/wrap-up-load.ts`
- `lib/tutoring/carry-over.ts`
- `lib/tutoring/outcome-progress.ts`
- `lib/tutoring/session-report-db.ts`
- `lib/tutoring/close-settings.ts (wrapUpDays)`
- `app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx`

**Tables:** `SessionOutcome`, `StudentSessionEnrollment`

---

### ⚙️ Service Layer

**Step 4** — `lib/tutoring/wrap-up-load.ts`

> DB side of the wrap-up: each student's plan per lesson, attempts, register and saved outcomes, with the suggestion.

**Data flow:** sessionId + centreId → StudentSessionEnrollment + masteryRulesFor (WF-3g) (plan items, paper, attempts, outcomes) + AttendanceRecord → WrapUpStudent[] (centre-scoped by the caller)

**Related files:**
- `lib/tutoring/wrap-up.ts`
- `app/api/academic/sessions/[sessionId]/wrap-up/route.ts`
- `app/dashboard/tutor/attendance/[sessionId]/page.tsx`

---

### 🏛 Domain Layer

**Step 5** — `lib/tutoring/wrap-up.ts`

> WF-3b rules: which students need a wrap-up, until when, and the outcome suggested per lesson.

**Data flow:** plan items + graded attempts + register → lessonGroups / suggestOutcome → wrap-up page and POST wrap-up (centre-scoped)

**Related files:**
- `lib/tutoring/wrap-up-load.ts`
- `app/api/academic/sessions/[sessionId]/wrap-up/route.ts`
- `app/dashboard/tutor/attendance/[sessionId]/page.tsx`
- `docs/research/session-close-and-resume.md (§3)`

---

### 🧪 Test Layer

**Step 6** — `tests/api/session-wrap-up.test.ts`

> WF-3b: after a session ends, the tutor confirms each student's register, outcome per lesson and a note for the family.

**Data flow:** tests → lib/tutoring/wrap-up.ts rules, POST /api/academic/sessions/[sessionId]/wrap-up, run-sheet checks (centre-scoped)

**Related files:**
- `lib/tutoring/wrap-up.ts`
- `lib/tutoring/wrap-up-load.ts`
- `app/api/academic/sessions/[sessionId]/wrap-up/route.ts`
- `lib/tutoring/run-sheet.ts`

---

**Step 7** — `tests/api/wrap-up-render.test.ts`

> WF-3b: the register page in wrap-up mode (presence pre-fill, outcome per lesson, family note) and the body it sends.

**Data flow:** tests → AttendanceMarkingClient + WrapUpFields (renderToStaticMarkup), wrapUpBody (centre-scoped)

**Related files:**
- `app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx`
- `app/dashboard/tutor/attendance/[sessionId]/WrapUpFields.tsx`

---

### 📦 Uncategorised (add `Layer:` to improve this tour)

**Step 8** — `app/dashboard/supervisor/today/page.tsx`

> Today in the centre: "Wrap-ups outstanding" KPI, a link to each session's wrap-up, earlier days' list.

---

**Step 9** — `app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx`

> On an ended session the register is the wrap-up: presence pre-fills Present, and saving also posts outcomes and family notes.

---

**Step 10** — `app/dashboard/tutor/attendance/[sessionId]/page.tsx`

> Once the session (or a student's part) has ended, this page is the wrap-up: register, outcome per lesson, note for the family.

---

**Step 11** — `app/dashboard/tutor/my-day/page.tsx`

> Today's Sessions: "Wrap-up: N outstanding" per completed session, and earlier days' outstanding wrap-ups.

---

**Step 12** — `lib/tutoring/run-sheet-load.ts`

> loadEarlierWrapUps: wrap-ups skipped on earlier days stay listed until the centre's expiry.

---
