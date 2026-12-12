# FeatureTrace Tour: `parent-absence`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:parent-absence` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `AttendanceRecord`, `AuditEvent`, `CatchUpPackage`, `Notification` |
| Test files | `tests/api/parent-absence-withdraw.test.ts, tests/api/parent-session.test.ts (render)`, `tests/api/parent-absences.test.ts, tests/api/parent-absence-notice.test.ts`, `tests/api/parent-absences.test.ts, tests/api/parent-absence-withdraw.test.ts, tests/api/parent-absence-notice.test.ts,`, `tests/api/parent-dashboard-view.test.ts, tests/api/parent-sessions.test.ts, tests/new-screens.spec.ts (dialog focus/Escape)`, `tests/api/student-read-owner.test.ts` |
| Files in chain | 7 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/parent/ReportAbsenceButton.tsx`

> "Absent or late?" (WF-14c; was "Report absence"): a small confirm dialog (optional reason) → POST /api/v1/absences → "Absence reported".

**Data flow:** Next session card (ParentDashboardView) / Sessions page rows → this → POST /api/v1/absences → router.refresh() (centre-scoped)

**Related files:**
- `app/api/v1/absences/route.ts`
- `lib/absences.ts`
- `app/dashboard/parent/ParentDashboardView.tsx`
- `app/dashboard/parent/sessions/ParentSessionsView.tsx`

---

**Step 2** — `components/parent/WithdrawAbsenceButton.tsx`

> WF-14: "{child} can come after all": takes back the parent's own absence report before the

**Data flow:** ParentSessionDetail / ParentSessionsView rows → DELETE /api/v1/absences {sessionId, studentId} → router.refresh() (centre-scoped)

**Related files:**
- `app/api/v1/absences/route.ts`
- `components/parent/ReportAbsenceButton.tsx`

---

### 🔌 Router Layer

**Step 3** — `app/api/v1/absences/route.ts`

> POST: a parent reports their child absent from an upcoming session they're enrolled in.

**Data flow:** POST {sessionId, studentId, reason?} → parent owns child → enrolment → future, not cancelled/completed

**Related files:**
- `lib/absences.ts`
- `lib/catchups.ts`
- `components/parent/ReportAbsenceButton.tsx`

**Tables:** `AttendanceRecord`, `CatchUpPackage`, `Notification`, `AuditEvent`

---

### 🏛 Domain Layer

**Step 4** — `lib/absences.ts`

> A parent reports their child absent from an upcoming session (dashboard Next session card, Sessions page).

**Data flow:** ReportAbsenceButton → POST /api/v1/absences → validateAbsence → AttendanceRecord ABSENT (absenceNote) → ensureCatchUpForAbsence → tutor notification + audit (centre-scoped)

**Related files:**
- `app/api/v1/absences/route.ts`
- `components/parent/ReportAbsenceButton.tsx`

---

### 🧪 Test Layer

**Step 5** — `tests/api/parent-absence-notice.test.ts`

> WF-14b: a parent says the child will be late or will join online (hybrid sessions with a link):

**Data flow:** POST/DELETE /api/v1/absences (mocked Prisma) → validateAbsence / noticeLabel → AttendanceRecord.parentNotice → notification → audit (centre-scoped)

**Related files:**
- `app/api/v1/absences/route.ts`
- `lib/absences.ts`
- `lib/parent-session.ts`
- `lib/tutoring/run-sheet.ts`

---

**Step 6** — `tests/api/parent-absence-withdraw.test.ts`

> WF-14: a parent withdraws their own absence report ("Jane can come after all") until the session

**Data flow:** DELETE /api/v1/absences (mocked Prisma) → withdrawCheck → AttendanceRecord → withdrawCatchUpForAttendance → audit (centre-scoped)

**Related files:**
- `app/api/v1/absences/route.ts`
- `lib/parent-session.ts (withdrawCheck)`
- `lib/catchups.ts`

---

**Step 7** — `tests/api/parent-absences.test.ts`

> A parent reports their child absent from an upcoming session: attendance ABSENT, catch-up, tutor told, audited.

**Data flow:** POST /api/v1/absences (mocked Prisma) → AttendanceRecord ABSENT → catch-up → notification → audit (centre-scoped)

**Related files:**
- `app/api/v1/absences/route.ts`
- `lib/absences.ts`

---
