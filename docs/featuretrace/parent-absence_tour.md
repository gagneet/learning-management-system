# FeatureTrace Tour: `parent-absence`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:parent-absence` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `AttendanceRecord`, `AuditEvent`, `CatchUpPackage`, `Notification` |
| Test files | `tests/api/parent-absences.test.ts`, `tests/api/parent-dashboard-view.test.ts, tests/api/parent-sessions.test.ts, tests/new-screens.spec.ts (dialog focus/Escape)` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/parent/ReportAbsenceButton.tsx`

> "Report absence": a small confirm dialog (optional reason) → POST /api/v1/absences → "Absence reported".

**Data flow:** Next session card (ParentDashboardView) / Sessions page rows → this → POST /api/v1/absences → router.refresh() (centre-scoped)

**Related files:**
- `app/api/v1/absences/route.ts`
- `lib/absences.ts`
- `app/dashboard/parent/ParentDashboardView.tsx`
- `app/dashboard/parent/sessions/ParentSessionsView.tsx`

---

### 🔌 Router Layer

**Step 2** — `app/api/v1/absences/route.ts`

> POST: a parent reports their child absent from an upcoming session they're enrolled in.

**Data flow:** POST {sessionId, studentId, reason?} → parent owns child → enrolment → future, not cancelled/completed

**Related files:**
- `lib/absences.ts`
- `lib/catchups.ts`
- `components/parent/ReportAbsenceButton.tsx`

**Tables:** `AttendanceRecord`, `CatchUpPackage`, `Notification`, `AuditEvent`

---

### 🏛 Domain Layer

**Step 3** — `lib/absences.ts`

> A parent reports their child absent from an upcoming session (dashboard Next session card, Sessions page).

**Data flow:** ReportAbsenceButton → POST /api/v1/absences → validateAbsence → AttendanceRecord ABSENT (absenceNote) → ensureCatchUpForAbsence → tutor notification + audit (centre-scoped)

**Related files:**
- `app/api/v1/absences/route.ts`
- `components/parent/ReportAbsenceButton.tsx`

---

### 🧪 Test Layer

**Step 4** — `tests/api/parent-absences.test.ts`

> A parent reports their child absent from an upcoming session: attendance ABSENT, catch-up, tutor told, audited.

**Data flow:** POST /api/v1/absences (mocked Prisma) → AttendanceRecord ABSENT → catch-up → notification → audit (centre-scoped)

**Related files:**
- `app/api/v1/absences/route.ts`
- `lib/absences.ts`

---
