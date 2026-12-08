# R2-12: Admin screens still on the old design and wording (todo, P3)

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
