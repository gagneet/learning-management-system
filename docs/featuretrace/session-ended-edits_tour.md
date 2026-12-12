# FeatureTrace Tour: `session-ended-edits`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:session-ended-edits` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `StudentSessionEnrollment` |
| Test files | `tests/api/booking-conflicts.test.ts, tests/api/session-end.test.ts, tests/api/notifications-settle.test.ts, tests/api/session-ended-edits.test.ts,`, `tests/api/session-end.test.ts, tests/api/session-reopen.test.ts, tests/api/session-ended-edits.test.ts`, `tests/api/session-ended-edits.test.ts`, `tests/api/status-compare-and-set.test.ts`, `tests/api/tutoring-capacity-routes.test.ts, tests/api/booking-conflicts.test.ts, tests/api/session-ended-edits.test.ts` |
| Files in chain | 5 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/api/academic/sessions/[sessionId]/route.ts`

> AUD-security-5 (B-M4): a tutor can't change times or title once the session has ended; leaders can (audited).

**Data flow:** PUT /api/academic/sessions/[sessionId] → findConflicts (the session's tutor, room and students) → Session (centre-scoped)

**Related files:**
- `lib/tutoring/booking-conflicts.ts`
- `lib/notifications-db.ts (NOT-10: leaving Scheduled settles SESSION_UNRESOLVED)`
- `lib/tutoring/session-end.ts (AUD-security-5: endedSessionEditBlock)`

---

**Step 2** — `app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts`

> AUD-security-5 (B-M2): removing a student only undoes a booking (Scheduled, no work); 409 otherwise.

**Data flow:** DELETE → enrolmentRemoveBlock (session status, endedAt, wrapUpAt, report, _count of work) → 409 or delete + AuditLog (centre-scoped)

**Related files:**
- `lib/tutoring/session-end.ts`

---

**Step 3** — `app/api/academic/sessions/[sessionId]/students/route.ts`

> AUD-security-5 (B-L9): no adding a student once the session is Completed or Cancelled (409).

**Data flow:** tutor/admin UI → POST /api/academic/sessions/[sessionId]/students → findConflicts (WF-10) → reserveSessionSeats → StudentSessionEnrollment (centre-scoped)

**Related files:**
- `lib/tutoring/session-capacity.ts`
- `lib/tutoring/booking-conflicts.ts`
- `lib/tutoring/capacity.ts`
- `lib/tutoring/session-end.ts (AUD-security-5: enrolmentAddBlock)`

**Tables:** `StudentSessionEnrollment`

---

### ⚙️ Service Layer

**Step 4** — `lib/tutoring/session-end.ts`

> AUD-security-5: the rules for adding/removing a student and a tutor's time/title edits once a session has ended.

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

**Step 5** — `tests/api/session-ended-edits.test.ts`

> AUD-security-5: no adding or removing students, and no moving or renaming by a tutor, once a session has ended.

**Data flow:** tests → POST/DELETE sessions/[sessionId]/students[/studentId], PUT sessions/[sessionId] → 409 before any write (centre-scoped)

**Related files:**
- `lib/tutoring/session-end.ts`
- `app/api/academic/sessions/[sessionId]/students/route.ts`
- `app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts`
- `app/api/academic/sessions/[sessionId]/route.ts`

---
