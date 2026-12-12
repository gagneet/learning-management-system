# FeatureTrace Tour: `status-compare-and-set`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:status-compare-and-set` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/booking-conflicts.test.ts, tests/api/session-end.test.ts, tests/api/notifications-settle.test.ts, tests/api/session-ended-edits.test.ts,`, `tests/api/help-requests.test.ts, tests/api/status-compare-and-set.test.ts, tests/api/student-read-owner.test.ts`, `tests/api/status-compare-and-set.test.ts` |
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🔌 Router Layer

**Step 1** — `app/api/academic/help-requests/[id]/route.ts`

> AUD-security-4 (B-M3): the write is conditional on the status validated; 409 if it changed meanwhile.

**Data flow:** GET /api/academic/help-requests/[id] → canReadStudentRecord → HelpRequest (centre-scoped)

---

**Step 2** — `app/api/academic/sessions/[sessionId]/route.ts`

> AUD-security-4 (B-M1): the write is conditional on the status validated above; 409 if it changed meanwhile.

**Data flow:** PUT /api/academic/sessions/[sessionId] → findConflicts (the session's tutor, room and students) → Session (centre-scoped)

**Related files:**
- `lib/tutoring/booking-conflicts.ts`
- `lib/notifications-db.ts (NOT-10: leaving Scheduled settles SESSION_UNRESOLVED)`
- `lib/tutoring/session-end.ts (AUD-security-5: endedSessionEditBlock)`

---

### 🧪 Test Layer

**Step 3** — `tests/api/status-compare-and-set.test.ts`

> AUD-security-4 (B-M1, B-M3): the session PUT and the help-request PATCH write only

**Data flow:** tests → PUT sessions/[sessionId], PATCH help-requests/[id] → conditional write on status (centre-scoped)

**Related files:**
- `app/api/academic/sessions/[sessionId]/route.ts`
- `app/api/academic/help-requests/[id]/route.ts`
- `lib/help-requests-db.ts`

---
