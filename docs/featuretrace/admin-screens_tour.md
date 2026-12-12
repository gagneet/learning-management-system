# FeatureTrace Tour: `admin-screens`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:admin-screens` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/admin-screens.test.ts` |
| Files in chain | 11 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/classes/[id]/edit/EditClassForm.tsx`

> R2-12: edit a class: name, subject, tutor, dates and From Year / To Year (validated on the server).

**Data flow:** fields → PATCH /api/academic/classes/[id] (centre from the session) → refresh (centre-scoped)

**Related files:**
- `app/admin/classes/[id]/edit/page.tsx, lib/admin/class-years.ts, app/api/academic/classes/[id]/route.ts`

---

**Step 2** — `app/admin/classes/[id]/edit/StudentManagement.tsx`

> R2-12: the students in a class: add from the centre's students, remove with an in-place ConfirmButton.

**Data flow:** page (members + centre students) → POST/DELETE /api/academic/classes/[id]/members → refresh (centre-scoped)

**Related files:**
- `app/admin/classes/[id]/edit/page.tsx`

---

**Step 3** — `app/admin/courses/CourseStatusButton.tsx`

> R2-12: Publish / Move to draft on a course row; the server's reason shows when it refuses.

**Data flow:** click → PATCH /api/v1/courses/[id] { status } → refresh, or the refusal in words (centre-scoped)

**Related files:**
- `app/api/v1/courses/[id]/route.ts, app/admin/courses/page.tsx, lib/admin/course-publish.ts`

---

**Step 4** — `app/admin/courses/page.tsx`

> R2-12: lessons per course, "No lessons" on an empty published course, Publish / Move to draft (admins).

**Data flow:** searchParams → parseListParams(ADMIN_COURSES_SPEC) → adminCoursesWhere (centre) → list

**Related files:**
- `components/curriculum/SkillMapNote.tsx, lib/list-specs.ts, components/list/*, components/templates/ListPage.tsx`

---

**Step 5** — `app/dashboard/SuperAdminHome.tsx`

> R2-12: super admin Home in the AetherLearn style: centres with counts, health, things waiting

**Data flow:** app/dashboard/page.tsx (Prisma, every centre) → SuperAdminHomeProps → this view (global)

**Related files:**
- `app/dashboard/page.tsx, components/ui/Card.tsx, components/dashboard/ActionCardsSection.tsx`

---

### 🔌 Router Layer

**Step 6** — `app/admin/classes/[id]/edit/page.tsx`

> R2-12: edit a class: one h1 (the class name), its details and "Students in this class".

**Data flow:** auth() (admins, centre-scoped) → class + members, the centre's tutors and students → EditClassForm + StudentManagement

**Related files:**
- `app/admin/classes/[id]/edit/EditClassForm.tsx, app/admin/classes/[id]/edit/StudentManagement.tsx`

---

**Step 7** — `app/api/v1/courses/[id]/route.ts`

> R2-12: change a course's status (Draft / Published / Archived); publishing needs a lesson.

**Data flow:** PATCH { status } → auth (super admin / centre admin) → course in the viewer's centre → publishBlock → update + audit (centre-scoped)

**Related files:**
- `lib/admin/course-publish.ts, app/admin/courses/CourseStatusButton.tsx, app/admin/courses/page.tsx`

---

**Step 8** — `app/dashboard/page.tsx`

> R2-12: /dashboard sends each role to its Home; the super admin's Home is built here.

**Data flow:** auth() → role redirect; SUPER_ADMIN → Prisma (every centre: counts, pending approvals, admin sign-ins, DB ping) → SuperAdminHome (global)

**Related files:**
- `app/dashboard/SuperAdminHome.tsx, lib/version.ts, components/dashboard/config/dashboardActions.ts`

---

### 🏛 Domain Layer

**Step 9** — `lib/admin/class-years.ts`

> R2-12: a class's year range in Australian school years (Foundation–Year 12), From ≤ To.

**Data flow:** form value → parseYearRange → ClassCohort.gradeMin/gradeMax (0 = Foundation) (centre-scoped)

**Related files:**
- `app/api/academic/classes/route.ts, app/api/academic/classes/[id]/route.ts, app/admin/classes/create/CreateClassForm.tsx,`
- `app/admin/classes/[id]/edit/EditClassForm.tsx`

---

**Step 10** — `lib/admin/course-publish.ts`

> R2-12: a course is published only once it has at least one lesson.

**Data flow:** requested status + lesson count → publishBlock → PATCH /api/v1/courses/[id] (centre-scoped)

**Related files:**
- `app/api/v1/courses/[id]/route.ts, app/admin/courses/page.tsx, app/admin/courses/CourseStatusButton.tsx`

---

### 🧪 Test Layer

**Step 11** — `tests/api/admin-screens.test.ts`

> R2-12: admin screens in the AetherLearn style and wording.

**Data flow:** tests → parseYearRange · class routes · publishBlock · PATCH /api/v1/courses/[id] · crumbsFor · analyticsScope ·

---
