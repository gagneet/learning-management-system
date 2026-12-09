# R2-12: Admin screens still on the old design and wording (in progress, PR pending, P3)

| # | Where | Seen | Change |
|---|---|---|---|
| 1 | Super admin Home | "Welcome, Super Admin!", emoji tiles, "centers" | AetherLearn Home like the other roles: centres, sign-ins, health, things needing a decision |
| 2 | `/admin/classes/[id]/edit` | No page heading; "Teacher", "Student Management" | `h1`, "Tutor", "Students in this class" |
| 3 | Class list | "Room for 18, above 6" | "6 of 18 places taken" |
| 4 | Create class | "Min grade / Max grade" | "From Year / To Year" (AU), validated From ≤ To |
| 5 | Classes | Every class "0 active rules" though sessions repeat weekly | Seed the recurrence rule, or show the real schedule |
| 6 | Courses | "Advanced Mathematics: Calculus" is Published with 0 modules | Publishing needs at least one lesson; warn on empty published courses |
| 7 | System Analytics | "Enrolments per user 22.9%", course counts, one-bar chart | Measures of this product: active students, sessions delivered, attendance, lessons marked, time to mark, by centre |
| 8 | Supervisor → student profile | Breadcrumb "My Students" goes to the tutor's page and bounces a supervisor Home | Role-aware breadcrumb |
| 9 | Centre Settings | An empty box means "use the platform value" but does not show it | Placeholder with the inherited value ("Platform: 70") |

User management is its own slice (R2-5).

**Acceptance**: each row; no admin page uses "teacher", "grade" or "center" in visible text; every admin page has one `h1`.

**Tests**
- Negative: publish a course with no lessons → refused with the reason; class From Year > To Year
- Positive: supervisor breadcrumb returns to the supervisor's student list
- Edge: SUPER_ADMIN with no centre selected on centre-scoped analytics

**Built** (branch `r2-12-admin-screens`)

| # | What | Where |
|---|---|---|
| 1 | Super admin Home "Platform overview": key figures (centres, students, tutors, waiting for a decision, database + version), centres table (students, tutors, classes), "Needs a decision" (pending approvals in every centre, oldest first, plus published courses with no lessons), recent admin sign-ins (centre time), Quick Actions. No emoji; the old `AdminDashboardClient` is gone. A super admin's Approvals page now lists every centre (the approve route already allowed it) | `app/dashboard/page.tsx`, `app/dashboard/SuperAdminHome.tsx`, `app/dashboard/supervisor/governance/approvals/page.tsx`, `lib/list-specs.ts` (`approvalsWhere(undefined)`) |
| 2 | Edit class: h1 (class name, eyebrow "Edit class"), "Class details", "Students in this class"; From Year / To Year on the form (Foundation kept: `??` not `\|\|`); `StudentManagement` typed from Prisma (no `any`) | `app/admin/classes/[id]/edit/*` |
| 3 | "6 of 18 places taken"; above-6 note "Group size 18 is above 6"; search "Search class or tutor" | `app/admin/classes/page.tsx` |
| 4 | "From Year / To Year" selects (Foundation–Year 12, 0–12); server refuses From > To or out of range on create and edit (edit checks one end against the stored other) | `lib/admin/class-years.ts`, `app/api/academic/classes/route.ts`, `.../[id]/route.ts` |
| 5 | Real schedule, not seeded rules: the week calendar adds the class's booked sessions (centre time; a session at a rule's slot shows once) and the header says "Meets Mon 16:30, Wed 16:30" from the sessions four weeks either side | `lib/admin/week-calendar.ts` (`weekSlots(rules, monday, sessions, tz)`, `weeklyPattern`), `app/admin/classes/[id]/schedule/page.tsx` |
| 6 | No course status route existed, so `PATCH /api/v1/courses/[id]` (super admin / centre admin, centre-scoped, audited) with `publishBlock`; courses table: Lessons column, "No lessons" note on an empty published course, Publish / Move to draft with the refusal shown | `lib/admin/course-publish.ts`, `app/api/v1/courses/[id]/route.ts`, `app/admin/courses/*` |
| 7 | System Analytics: active students, sessions delivered (Completed), attendance, lessons marked, time to mark (median hand-in → marked), in total and by centre, Week / Term / Year | `lib/admin/system-analytics.ts` (`analyticsScope`, `measureRows`), `app/admin/analytics/page.tsx`, `docs/metrics.md` |
| 8 | On a student profile a centre admin / supervisor / super admin's "My Students" crumb is "Students" → `/admin/users?role=STUDENT` | `lib/navigation.ts` (`crumbsFor`) |
| 9 | Centre Settings placeholders "Platform: 5", "Platform: 70%" (a student's: "Centre: 70%") | `components/tutoring/SessionCloseSettingsForm.tsx`, `MasteryRulesForm.tsx` |

**Decisions**
- Edge (analytics): a super admin with no centre picked sees **all centres** (totals + a row per centre, the total row shown when there is more than one); a picker narrows to one; an unknown `?centre=` falls back to all. Other admins always see their own centre. Periods use the picked centre's time zone, or the super admin's home centre's for "All centres".
- Row 5: no seed change (seed files are owned elsewhere); the schedule shows booked sessions.
- `roleBars` / `statusBars` (users by role, courses by status) were deleted with their tests: nothing else used them.
- Acceptance scan (`tests/api/admin-screens.test.ts`): JSX text and visible string props in `app/admin/**/*.tsx` have no "teacher", "grade" or "center"; each `page.tsx` has exactly one h1 source (a template that renders one, its own `<h1>`, or a local component's), a source-level check.

**Not done**: the edit class form keeps its older field styling (only the fields named here changed). E2E (`tests/dashboard.spec.ts`) updated for the new Home but not run (no database in the agent's worktree).
