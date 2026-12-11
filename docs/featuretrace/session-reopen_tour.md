# FeatureTrace Tour: `session-reopen`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:session-reopen` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/session-end.test.ts, tests/api/session-reopen.test.ts, tests/api/session-ended-edits.test.ts`, `tests/api/session-reopen.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/api/academic/sessions/[sessionId]/reopen/route.ts`

> WF-3c: "Reopen session" / "Reopen for [student]" from the tutor console.

**Data flow:** POST {studentId?} → reopenCheck (closeSettingsFor reopen window; leaders unlimited) → Session COMPLETED → LIVE and/or

**Related files:**
- `lib/tutoring/session-end.ts`
- `lib/tutoring/close-settings.ts`
- `components/tutoring/TutorConsole.tsx`

---

### ⚙️ Service Layer

**Step 2** — `lib/tutoring/session-end.ts`

> WF-3c: the one rule for reopening (window, wrap-up saved) and which students a session reopen brings back.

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

**Step 3** — `tests/api/session-reopen.test.ts`

> WF-3c: the tutor (within the reopen window) or a centre leader reopens a session, or one student.

**Data flow:** tests → POST sessions/[sessionId]/reopen → Session COMPLETED → LIVE, StudentSessionEnrollment.endedAt cleared (centre-scoped)

**Related files:**
- `lib/tutoring/session-end.ts`
- `app/api/academic/sessions/[sessionId]/reopen/route.ts`

---
