# FeatureTrace Tour: `p7-admin`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:p7-admin` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/admin-screens.test.ts`, `tests/api/p7-admin-pages.test.ts`, `tests/api/p7-admin-pages.test.ts, tests/api/admin-screens.test.ts`, `tests/api/p7-admin-pages.test.ts, tests/api/users-me-avatar.test.ts` |
| Files in chain | 26 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/assessments/AssessmentAdminClient.tsx`

> Assessment levels table: search, Active only switch, lessons by subject, owner, activate/deactivate.

**Data flow:** levels (server) → filter in memory → PATCH /api/v1/assessment-levels/[id] (optimistic, reverted on failure)

**Related files:**
- `app/admin/assessments/page.tsx`

---

**Step 2** — `app/admin/classes/[id]/schedule/ScheduleRuleForm.tsx`

> Add a weekly schedule rule (days, time, length, dates); the API generates the class's sessions.

**Data flow:** fields → POST /api/academic/classes/[id]/schedule → router.refresh() (calendar + rules re-render), or the 409

**Related files:**
- `app/admin/classes/[id]/schedule/page.tsx, app/api/academic/classes/[id]/schedule/route.ts`

---

**Step 3** — `app/admin/classes/[id]/schedule/WeekCalendar.tsx`

> Class week calendar: seven day columns (Mon–Sun) with each recurring slot's start–end; today marked in words.

**Data flow:** page → weekSlots(rules, monday) → this view (no I/O)

**Related files:**
- `lib/admin/week-calendar.ts, app/admin/classes/[id]/schedule/page.tsx`

---

**Step 4** — `app/admin/classes/create/CreateClassForm.tsx`

> New class form: class, tutor, dates, group size (GroupSizeWarning inline above 6), From Year / To Year (R2-12); Create / Cancel.

**Data flow:** fields → POST /api/academic/classes (centre from the session) → /admin/classes

**Related files:**
- `app/admin/classes/create/page.tsx, components/tutoring/GroupSizeWarning.tsx, lib/tutoring/capacity.ts`

---

**Step 5** — `app/admin/classes/page.tsx`

> Template B: a seat bar per class (one tick per student, amber above 6), "6 of 18 places taken" (R2-12) and a worded warning above 6.

**Data flow:** searchParams → parseListParams(ADMIN_CLASSES_SPEC) → adminClassesWhere (centre, active) → table

**Related files:**
- `lib/list-specs.ts, components/list/*, components/ui/SeatBar.tsx, lib/tutoring/capacity.ts`

---

**Step 6** — `app/admin/courses/page.tsx`

> Template B: a table of courses with status in words, tutor, modules and students.

**Data flow:** searchParams → parseListParams(ADMIN_COURSES_SPEC) → adminCoursesWhere (centre) → list

**Related files:**
- `lib/list-specs.ts, components/list/*, components/templates/ListPage.tsx`

---

**Step 7** — `app/admin/login-logs/page.tsx`

> Template B: a log table; role chips in role tints, result in words.

**Data flow:** searchParams → parseListParams(LOGIN_LOGS_SPEC) → loginLogsWhere (centre) → table

**Related files:**
- `lib/list-specs.ts, components/list/*, components/ui/RoleChip.tsx`

---

**Step 8** — `app/admin/settings/page.tsx`

> Template F: sectioned settings (tutoring, rewards switch, supervisor money (D5), privacy, devices); each section saves on its own.

**Data flow:** this page → prisma.center.findUnique → TutoringSettingsForm → PUT /api/academic/centre-settings (centre-scoped)

**Related files:**
- `components/tutoring/TutoringSettingsForm.tsx`
- `app/api/academic/centre-settings/route.ts`
- `lib/tutoring/capacity.ts`
- `components/templates/FormPage.tsx`

---

**Step 9** — `app/admin/users/page.tsx`

> Template B: role chips in their role tints (ASSESSOR included); the role filter lists every Role.

**Data flow:** searchParams → parseListParams(ADMIN_USERS_SPEC) → adminUsersWhere (centre-scoped) → table

**Related files:**
- `lib/list-specs.ts, components/list/*, components/ui/RoleChip.tsx, components/templates/ListPage.tsx`

---

**Step 10** — `app/dashboard/profile/ProfileForm.tsx`

> My profile form (template F): name, language, and — by role and age — about me, avatar URL and date of birth.

**Data flow:** page (server: user + rules) → this form → PATCH /api/users/me (enforces the same rules) → session update + refresh

**Related files:**
- `app/dashboard/profile/page.tsx, app/api/users/me/route.ts, lib/profile-rules.ts`

---

**Step 11** — `app/dashboard/settings/page.tsx`

> Settings (template F): theme, reading mode (easy-read font / calm via data-mode), read aloud, this device.

**Data flow:** choice → ThemeContext.setThemeMode (<html> class + PATCH /api/users/theme) · setAccessibilityMode (<html data-mode> + localStorage)

**Related files:**
- `contexts/ThemeContext.tsx, app/globals.css ([data-mode]), components/shell/AccountMenu.tsx (links to #reading),`
- `components/settings/ChoiceGroup.tsx, components/CentreDeviceToggle.tsx, app/dashboard/profile/page.tsx (name and details)`

---

**Step 12** — `components/settings/ChoiceGroup.tsx`

> Radio cards for a one-of-n preference (theme, reading mode): a real radio group, the choice in words plus a hint.

**Related files:**
- `app/dashboard/settings/page.tsx`

---

**Step 13** — `components/ui/RoleChip.tsx`

> Role chip: the role in words ("Tutor", "Assessor") on its role tint pill (lib/design/tokens.ts ROLE_TINTS).

**Related files:**
- `lib/navigation.ts (roleLabel), components/ui/Chip.tsx, app/admin/users/page.tsx`

---

### 🔌 Router Layer

**Step 14** — `app/admin/analytics/page.tsx`

> System analytics (template G, R2-12): measures of this product for the period, in total and by centre:

**Data flow:** auth() (admins) + ?period= ?centre= → analyticsScope → periodRanges (centre time) → Prisma (centre-scoped) → measureRows → AnalyticsPage

**Related files:**
- `lib/admin/system-analytics.ts, lib/supervisor-analytics.ts, components/templates/AnalyticsPage.tsx, docs/metrics.md`

---

**Step 15** — `app/admin/assessments/page.tsx`

> Assessment levels (template B): curriculum levels with lesson counts, owner (platform or centre), activate switch.

**Data flow:** auth() (admins) → assessmentAge + visible curriculum (platform + this centre) → resolve → AssessmentAdminClient

**Related files:**
- `lib/academic/curriculum.ts, lib/admin/curriculum-owner.ts, app/admin/assessments/AssessmentAdminClient.tsx`

---

**Step 16** — `app/admin/classes/[id]/schedule/page.tsx`

> Class schedule (template E): a week calendar of the class's recurring slots, the rules, and Add rule.

**Data flow:** auth() (admins, centre-scoped) → classCohort + scheduleRules + sessions (±5 weeks) → weekSlots / weeklyPattern (centre-local) → WeekCalendar + rules + ScheduleRuleForm

**Related files:**
- `lib/admin/week-calendar.ts, app/admin/classes/[id]/schedule/WeekCalendar.tsx, app/admin/classes/[id]/schedule/ScheduleRuleForm.tsx`

---

**Step 17** — `app/admin/classes/create/page.tsx`

> New class (template F): the create form with the group-size warning inline next to the field.

**Data flow:** auth() (admins) → tutors in the centre → CreateClassForm → POST /api/academic/classes

**Related files:**
- `app/admin/classes/create/CreateClassForm.tsx, components/tutoring/GroupSizeWarning.tsx`

---

**Step 18** — `app/courses/[slug]/lessons/[lessonId]/page.tsx`

> Course lesson (template C): record header (course, module, tutor), the lesson plan, attached content.

**Data flow:** auth() → prisma.lesson (centre-scoped; students/parents: published + enrolled) → RecordHeader + LessonPlanPreview

**Related files:**
- `app/courses/[slug]/page.tsx, components/lesson-plans/LessonPlanPreview.tsx`

---

**Step 19** — `app/courses/[slug]/page.tsx`

> Course (template C): record header (tutor, modules, lessons, progress), then modules with their lessons.

**Data flow:** auth() → prisma.course by slug (centre-scoped; learners/parents: published only) → RecordHeader + module cards

**Related files:**
- `app/courses/page.tsx, app/courses/[slug]/lessons/[lessonId]/page.tsx, components/templates/RecordHeader.tsx`

---

**Step 20** — `app/courses/page.tsx`

> Courses (template B, card rows): the centre's courses; students see published ones with their progress.

**Data flow:** auth() → prisma.course (centre-scoped; students: published + own enrolment) → LinkCard grid

**Related files:**
- `app/courses/[slug]/page.tsx, components/ui/Card.tsx`

---

**Step 21** — `app/dashboard/profile/page.tsx`

> My profile (template F), the same page for every role: who you are, your details form, and role facts.

**Data flow:** auth() → prisma.user (own record + role relations) → ProfileForm (PATCH /api/users/me) + read-only sections

**Related files:**
- `app/dashboard/profile/ProfileForm.tsx, lib/profile-rules.ts, components/ui/RoleChip.tsx`

---

### 🏛 Domain Layer

**Step 22** — `lib/admin/curriculum-owner.ts`

> Curriculum ownership: platform rows have no centre; centre-authored rows supersede them for that centre.

**Related files:**
- `lib/academic/curriculum.ts, app/admin/assessments/page.tsx`

---

**Step 23** — `lib/admin/system-analytics.ts`

> System analytics (R2-12): measures of this product by centre: active students, sessions delivered,

**Data flow:** role + ?centre= → analyticsScope; Prisma rows (centre-scoped) → measureRows → app/admin/analytics/page.tsx

**Related files:**
- `lib/supervisor-analytics.ts (attendanceRate, METRIC_HINT), lib/marking/queue.ts (median), docs/metrics.md`

---

**Step 24** — `lib/admin/week-calendar.ts`

> Class week calendar: a class's active schedule rules laid out on the seven days of one week.

**Data flow:** ClassScheduleRule[] + Session[] + week (Monday, centre-local date) → weekSlots / weeklyPattern → schedule page (centre-scoped)

**Related files:**
- `app/admin/classes/[id]/schedule/page.tsx`

---

**Step 25** — `lib/profile-rules.ts`

> Profile rules: students under 15 write no free text about themselves (bio); age comes from the date of birth.

**Data flow:** User.dateOfBirth → ageInYears → studentMayWriteFreeText → profile form (fields shown) + PATCH /api/users/me (enforced)

**Related files:**
- `app/dashboard/profile/ProfileForm.tsx, app/api/users/me/route.ts`

---

### 🧪 Test Layer

**Step 26** — `tests/api/p7-admin-pages.test.ts`

> Phase 7 admin, shared and assessor pages: the pure shaping behind each redesigned page.

**Related files:**
- `components/ui/RoleChip.tsx, lib/profile-rules.ts, lib/admin/week-calendar.ts, lib/marking/turnaround.ts,`
- `lib/marking/moderation.ts, lib/marking/rubrics.ts, components/templates/FormPage.tsx`

---
