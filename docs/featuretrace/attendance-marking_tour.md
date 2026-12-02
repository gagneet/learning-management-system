# FeatureTrace Tour: `attendance-marking`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:attendance-marking` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/attendance-marking.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx`

> Attendance sheet (template F): large Present / Late / Absent / Excused toggles per student, notes, a sticky save bar.

**Data flow:** toggles → attendanceRecords → POST /api/academic/attendance/bulk → ABSENT creates a catch-up (ensureCatchUpForAbsence) → router.refresh

**Related files:**
- `app/dashboard/tutor/attendance/[sessionId]/page.tsx`
- `lib/attendance-marking.ts`
- `app/api/academic/attendance/bulk/route.ts`

---

**Step 2** — `app/dashboard/tutor/attendance/[sessionId]/page.tsx`

> Attendance for one of the tutor's sessions (template F).

**Data flow:** sessionId → Session (own sessions only) + enrolments + existing records → AttendanceMarkingClient

**Related files:**
- `app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx`
- `lib/attendance-marking.ts`

---

### 🏛 Domain Layer

**Step 3** — `lib/attendance-marking.ts`

> Pure helpers for the attendance sheet: counts, the save-bar summary, the rows to send.

**Data flow:** sheet state → attendanceRecords → POST /api/academic/attendance/bulk (ABSENT → ensureCatchUpForAbsence on the server)

**Related files:**
- `app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx`
- `app/api/academic/attendance/bulk/route.ts`

---

### 🧪 Test Layer

**Step 4** — `tests/api/attendance-marking.test.ts`

> Attendance sheet maths: counts, the save-bar summary and which rows are sent.

**Related files:**
- `lib/attendance-marking.ts`

---
