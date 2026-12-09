# FeatureTrace Tour: `people`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:people` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/people.test.ts`, `tests/api/people.test.ts (routes and rules)`, `tests/api/staff.test.ts` |
| Files in chain | 15 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/users/PeopleForms.tsx`

> R2-5a: the family forms: add a family, add a student under it, edit a person, deactivate / reactivate.

**Data flow:** form → POST /api/v1/families | …/students | /api/v1/staff | PATCH /api/v1/people/[id] | POST …/handover → router (centre-scoped)

**Related files:**
- `app/admin/users/families/new/page.tsx, app/admin/users/[id]/page.tsx, lib/people.ts`

---

**Step 2** — `app/admin/users/[id]/page.tsx`

> R2-5a/b: a person's page: details, family links, starting levels; for staff: role (upward → approval),

**Data flow:** session + id → prisma.user (same centre unless SUPER_ADMIN, read-only then) → PeopleForms (centre-scoped)

**Related files:**
- `app/admin/users/PeopleForms.tsx, app/api/v1/people/[id]/route.ts, app/api/v1/families/[id]/students/route.ts`

---

**Step 3** — `app/admin/users/families/new/page.tsx`

> R2-5a: "Add family" page: the parent first, then their children on the family's page.

**Data flow:** session (centre admin / supervisor) → NewFamilyForm → POST /api/v1/families (centre-scoped)

**Related files:**
- `app/admin/users/PeopleForms.tsx, app/admin/users/[id]/page.tsx`

---

**Step 4** — `app/admin/users/staff/new/page.tsx`

> R2-5b: "Add staff" page: the roles offered are the ones the caller may give.

**Data flow:** session (centre admin / super admin) → canAssignRole → NewStaffForm → POST /api/v1/staff (centre-scoped)

**Related files:**
- `app/admin/users/PeopleForms.tsx, lib/staff.ts`

---

### 🔌 Router Layer

**Step 5** — `app/api/v1/families/[id]/students/route.ts`

> R2-5a: "Add student" under a family: the student joins the parent's centre and links to the parent, audited.

**Data flow:** POST body → familyRequest → parent (same centre, PARENT) → personFields(STUDENT) → prisma.user.create → auditCreate (centre-scoped)

**Related files:**
- `lib/people.ts, lib/people-db.ts, app/admin/users/[id]/page.tsx`

---

**Step 6** — `app/api/v1/families/route.ts`

> R2-5a: "Add family": a parent account in the caller's centre (centre admin, supervisor), audited.

**Data flow:** POST body → familyRequest → personFields(PARENT) → prisma.user.create (centre from the session) → auditCreate (centre-scoped)

**Related files:**
- `lib/people.ts, lib/people-db.ts, app/admin/users/families/new/page.tsx`

---

**Step 7** — `app/api/v1/people/[id]/handover/route.ts`

> R2-5b: hand a staff member's upcoming sessions and claimed marking to colleagues before they leave.

**Data flow:** POST { sessionsTo?, markingTo? } → familyRequest(STAFF_MANAGERS) → colleagues (same centre, active, right role)

**Related files:**
- `lib/staff-db.ts, app/api/v1/people/[id]/route.ts, app/admin/users/[id]/page.tsx`

---

**Step 8** — `app/api/v1/people/[id]/route.ts`

> R2-5a: edit a parent or student (name, email, phone, birth date, school year) or deactivate / reactivate them.

**Data flow:** PATCH body → familyRequest → person (same centre, PARENT/STUDENT) → personFields + active → prisma.user.update → auditUpdate (centre-scoped)

**Related files:**
- `lib/people.ts, lib/people-db.ts, lib/auth.ts (signInBlocked), app/admin/users/[id]/page.tsx`

---

**Step 9** — `app/api/v1/staff/route.ts`

> R2-5b: "Add staff": a tutor, assessor, supervisor or finance admin (centre admin), or a centre admin

**Data flow:** POST body → familyRequest(STAFF_MANAGERS) → canAssignRole → personFields(STAFF) → prisma.user.create → auditCreate (centre-scoped)

**Related files:**
- `lib/staff.ts, lib/people-db.ts, app/admin/users/staff/new/page.tsx`

---

### ⚙️ Service Layer

**Step 10** — `lib/people-db.ts`

> R2-5a: shared request handling for the family routes: who may call, the body, "today" in the centre.

**Data flow:** request + session → familyRequest (role check, preventCentreIdInjection, centre "today") → route (centre-scoped)

**Related files:**
- `lib/people.ts, app/api/v1/families/route.ts, app/api/v1/families/[id]/students/route.ts, app/api/v1/people/[id]/route.ts`

---

**Step 11** — `lib/staff-db.ts`

> R2-5b: what a staff member still holds (upcoming sessions, claimed marking), handing it over, and the

**Data flow:** user id + centre → prisma.session / workMark / user (centre-scoped) → PATCH /api/v1/people/[id], POST …/handover

**Related files:**
- `lib/staff.ts, lib/tutoring/booking-conflicts.ts (findConflicts)`

---

### 🏛 Domain Layer

**Step 12** — `lib/people.ts`

> R2-5a: the rules for adding and editing a family member (pure): fields, school year, who can sign in.

**Data flow:** request body → personFields → { data } | { error } → POST /api/v1/families, …/students, PATCH /api/v1/people/[id] (centre-scoped)

**Related files:**
- `lib/people-db.ts, app/api/v1/families/route.ts, app/api/v1/families/[id]/students/route.ts, app/api/v1/people/[id]/route.ts`

---

**Step 13** — `lib/staff.ts`

> R2-5b: the staff rules (pure): who adds which role, which moves need an approval, who may approve.

**Data flow:** actor role + target role → canAssignRole / roleChange / roleChangeBlock → staff routes and approvals (centre-scoped)

**Related files:**
- `lib/staff-db.ts, app/api/v1/staff/route.ts, app/api/v1/people/[id]/route.ts, app/api/governance/approvals/[id]/approve/route.ts`

---

### 🧪 Test Layer

**Step 14** — `tests/api/people.test.ts`

> R2-5a: families and students added, edited and deactivated in the app (centre-scoped, audited).

**Data flow:** tests → personFields · signInBlocked (pure) · POST /api/v1/families · POST /api/v1/families/[id]/students · PATCH /api/v1/people/[id]

---

**Step 15** — `tests/api/staff.test.ts`

> R2-5b: staff added by a centre admin, role changes (upward ones approved by someone else),

**Data flow:** tests → canAssignRole · roleChange · roleChangeBlock (pure) · POST /api/v1/staff · PATCH /api/v1/people/[id]

---
