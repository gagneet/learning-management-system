# FeatureTrace Tour: `tutoring-console`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutoring-console` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/tutoring-console.test.ts` |
| Files in chain | 6 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/sessions/[id]/live/page.tsx`

> Live tutor console: loads every enrolled student's state; ?focus= opens one student.

**Data flow:** auth() → canRunConsole → Session + enrolments + plans + help + ActivityLog → studentState/sortByNeed → TutorConsole (centre-scoped)

**Related files:**
- `lib/tutoring/console.ts`
- `components/tutoring/TutorConsole.tsx`

---

**Step 2** — `components/tutoring/TutorConsole.tsx`

> Tutor console: every student as a tile sorted by need; focus mode for one student.

**Data flow:** console page props → POST visits, PATCH help-requests, POST tutor-notes, PUT session status → router.refresh (centre-scoped)

**Related files:**
- `lib/tutoring/console.ts`
- `app/dashboard/tutor/sessions/[id]/live/page.tsx`
- `components/tutoring/PlanEditor.tsx`

---

### 🔌 Router Layer

**Step 3** — `app/api/academic/sessions/[sessionId]/visits/route.ts`

> Records that the tutor went to a student (opening focus mode); feeds "minutes since visit".

**Data flow:** TutorConsole focus → POST /api/academic/sessions/[sessionId]/visits → recordWork(TUTOR_VISIT) (centre-scoped)

**Related files:**
- `lib/tutoring/console.ts`
- `lib/tutoring/work-record.ts`

---

### 🏛 Domain Layer

**Step 4** — `lib/tutoring/console.ts`

> How much each student needs the tutor right now, and who may run the console.

**Data flow:** console page → studentState/sortByNeed → tiles; visits route → recordWork(TUTOR_VISIT) (centre-scoped)

**Related files:**
- `app/dashboard/tutor/sessions/[id]/live/page.tsx`
- `components/tutoring/TutorConsole.tsx`
- `app/api/academic/sessions/[sessionId]/visits/route.ts`

---

### 🧪 Test Layer

**Step 5** — `tests/api/tutoring-console.test.ts`

> TC-7 rules: each student's need state, need ranking, tutor-visit tracking.

**Data flow:** tests → lib/tutoring/console.ts, POST /api/academic/sessions/[sessionId]/visits (centre-scoped)

**Related files:**
- `lib/tutoring/console.ts`
- `app/api/academic/sessions/[sessionId]/visits/route.ts`

---

**Step 6** — `tests/tutoring-console.spec.ts`

> E2E: the tutor sees every student by need, opens focus (a recorded visit), and is kept out of others' sessions.

**Data flow:** tutor browser → /dashboard/tutor/sessions/[id]/live → POST visits (centre-scoped)

**Related files:**
- `components/tutoring/TutorConsole.tsx`
- `app/dashboard/tutor/sessions/[id]/live/page.tsx`

---
