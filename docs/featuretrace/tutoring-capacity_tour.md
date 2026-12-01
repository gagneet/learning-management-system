# FeatureTrace Tour: `tutoring-capacity`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutoring-capacity` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `Center`, `Session`, `StudentSessionEnrollment` |
| Test files | `tests/api/tutoring-capacity-routes.test.ts`, `tests/api/tutoring-capacity.test.ts` |
| Files in chain | 10 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/settings/page.tsx`

> Centre settings page: group size and lesson length.

**Data flow:** this page → prisma.center.findUnique → TutoringSettingsForm → PUT /api/academic/centre-settings (centre-scoped)

**Related files:**
- `components/tutoring/TutoringSettingsForm.tsx`
- `app/api/academic/centre-settings/route.ts`
- `lib/tutoring/capacity.ts`

---

**Step 2** — `components/tutoring/GroupSizeWarning.tsx`

> Inline warning shown wherever an admin sets a group size above 6.

**Data flow:** group-size inputs → GroupSizeWarning (no I/O) (global)

**Related files:**
- `lib/tutoring/capacity.ts`
- `components/tutoring/TutoringSettingsForm.tsx`
- `app/admin/settings/page.tsx`

---

**Step 3** — `components/tutoring/TutoringSettingsForm.tsx`

> Admin form for centre group size and lesson length.

**Data flow:** this form → PUT /api/academic/centre-settings → Center.settings.tutoring (centre-scoped)

**Related files:**
- `app/admin/settings/page.tsx`
- `app/api/academic/centre-settings/route.ts`
- `components/tutoring/GroupSizeWarning.tsx`

---

### 🔌 Router Layer

**Step 4** — `app/api/academic/centre-settings/route.ts`

> Read/update the centre's tutoring settings (group size, lesson length).

**Data flow:** admin settings page → GET/PUT /api/academic/centre-settings → Center.settings.tutoring (centre-scoped)

**Related files:**
- `lib/tutoring/capacity.ts`
- `app/admin/settings/page.tsx`

**Tables:** `Center`

---

**Step 5** — `app/api/academic/sessions/[sessionId]/students/route.ts`

> List/add/remove students in a session; adds reserve a seat first.

**Data flow:** tutor/admin UI → POST /api/academic/sessions/[sessionId]/students → reserveSessionSeats → StudentSessionEnrollment (centre-scoped)

**Related files:**
- `lib/tutoring/session-capacity.ts`
- `lib/tutoring/capacity.ts`

**Tables:** `StudentSessionEnrollment`

---

**Step 6** — `app/api/academic/sessions/manage/route.ts`

> Create a session with its students; enforces group size and maxStudents.

**Data flow:** session planner → POST /api/academic/sessions/manage → effectiveCapacity → Session + StudentSessionEnrollment (centre-scoped)

**Related files:**
- `lib/tutoring/capacity.ts`
- `lib/tutoring/session-capacity.ts`

**Tables:** `Session`, `StudentSessionEnrollment`

---

### ⚙️ Service Layer

**Step 7** — `lib/tutoring/session-capacity.ts`

> Transactional seat reservation for session enrolments.

**Data flow:** enrolment routes → reserveSessionSeats(tx) → pg_advisory_xact_lock + StudentSessionEnrollment count (centre-scoped)

**Related files:**
- `lib/tutoring/capacity.ts`
- `app/api/academic/sessions/[sessionId]/students/route.ts`
- `app/api/academic/sessions/manage/route.ts`

**Tables:** `Session`, `Center`, `StudentSessionEnrollment`

---

### 🏛 Domain Layer

**Step 8** — `lib/tutoring/capacity.ts`

> Owner of group-size rules: centre settings, session capacity, >6 warning.

**Data flow:** Center.settings.tutoring + Session.maxStudents → effectiveCapacity → enrolment routes (centre-scoped)

**Related files:**
- `app/api/academic/sessions/[sessionId]/students/route.ts`
- `app/api/academic/sessions/manage/route.ts`
- `app/api/academic/centre-settings/route.ts`

**Tables:** `Center`, `Session`

---

### 🧪 Test Layer

**Step 9** — `tests/api/tutoring-capacity-routes.test.ts`

> Route-level enforcement of group size (TC-1).

**Data flow:** POST students / POST manage / PUT centre-settings → reserveSessionSeats → Session, Center (centre-scoped)

**Related files:**
- `app/api/academic/sessions/[sessionId]/students/route.ts`
- `app/api/academic/sessions/manage/route.ts`
- `app/api/academic/centre-settings/route.ts`
- `lib/tutoring/session-capacity.ts`

---

**Step 10** — `tests/api/tutoring-capacity.test.ts`

> Rules for configurable group size (TC-1).

**Data flow:** lib/tutoring/capacity.ts pure rules (centre-scoped)

**Related files:**
- `lib/tutoring/capacity.ts`
- `tasks/tutoring-core/TASKS.md`

---
