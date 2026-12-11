# FeatureTrace Tour: `session-end`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:session-end` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/session-end.test.ts`, `tests/api/session-end.test.ts, tests/api/session-reopen.test.ts, tests/api/session-ended-edits.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/api/academic/sessions/[sessionId]/students/[studentId]/end/route.ts`

> WF-3a: "End session for [student]" from the tutor console's focus panel.

**Data flow:** POST → endForStudent → StudentSessionEnrollment.endedAt, endedById; open help closed; AuditLog (centre-scoped)

**Related files:**
- `lib/tutoring/session-end.ts`
- `components/tutoring/TutorConsole.tsx`

---

### ⚙️ Service Layer

**Step 2** — `lib/tutoring/session-end.ts`

> WF-3a: a tutor ends the session for one student, or for all; the enrolment keeps when and by whom.

**Data flow:** end route / session PUT (COMPLETED) / expiry job → StudentSessionEnrollment.endedAt, endedById; student routes ask studentCanWork (centre-scoped)

**Related files:**
- `app/api/academic/sessions/[sessionId]/students/[studentId]/end/route.ts`
- `app/api/academic/sessions/[sessionId]/route.ts`
- `lib/tutoring/session-expiry.ts`
- `components/tutoring/TutorConsole.tsx`
- `app/api/academic/sessions/[sessionId]/reopen/route.ts`
- `lib/help-requests-db.ts (NOT-10: open help closed through moveHelpRequests, which settles the tutor's notice)`

---

### 🧪 Test Layer

**Step 3** — `tests/api/session-end.test.ts`

> WF-3a: a tutor ends the session for one student, or for all; the enrolment keeps when and by whom.

**Data flow:** tests → POST sessions/[sessionId]/students/[studentId]/end, PUT sessions/[sessionId] (COMPLETED) → StudentSessionEnrollment.endedAt (centre-scoped)

**Related files:**
- `lib/tutoring/session-end.ts`
- `app/api/academic/sessions/[sessionId]/students/[studentId]/end/route.ts`
- `app/api/academic/sessions/[sessionId]/route.ts`

---

**Step 4** — `tests/api/tutor-console-render.test.ts`

> WF-3a: the whole TutorConsole rendered on the server: "End session for all", the Finished group,

**Data flow:** tests → components/tutoring/TutorConsole.tsx (renderToStaticMarkup) (centre-scoped)

**Related files:**
- `components/tutoring/TutorConsole.tsx`
- `lib/tutoring/session-end.ts`

---
