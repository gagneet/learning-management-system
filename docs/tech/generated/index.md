<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Generated documentation

Drafted from static evidence by `repolens docs generate`. Review before publishing; regenerate after the code changes.

Analysis complete: **no**
- JAVASCRIPT_PARSE_ERROR x5 (e.g. tests/new-screens.spec.ts:75, tests/new-screens.spec.ts:76, tests/new-screens.spec.ts:95)
- SQL_PARSE_ERROR x2 (e.g. prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql:23, prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql:29)

| Output | What it holds | Limit |
|---|---|---|
| [openapi.json](openapi.json) | 193 operations, 4 unserved calls | Paths, methods and path parameters come from route declarations; request and response schemas are only named when the source declares a model, and every unresolved part is listed in `x-repolens-gaps` rather than guessed (conservatively: `authentication` and `query parameters` are listed on every operation). A route that answers every method (a Pages Router API route) is under the path-item extension `x-repolens-any-method`, which Swagger UI and client generators do not show. |
| [schema.md](schema.md) ([.mmd](schema.mmd)) | 126 stores | The ER diagram shows only columns declared in scanned `CREATE TABLE`/`ALTER TABLE` DDL or a PostgreSQL Prisma schema, and relationships declared as foreign keys; MongoDB fields are not inferred. SQL files apply in path order, with `DROP TABLE`, `DROP COLUMN`, `RENAME` and `SET`/`DROP NOT NULL` applied; a dropped constraint is not, and `public.t` and `t` are separate tables. |
| [architecture.md](architecture.md) ([.mmd](architecture.mmd)) | 60 feature groups | Feature groups are route areas named by their first path segment, not business features, and the edges are static evidence, not observed traffic. |
| [debugging.md](debugging.md) | static trace plans for 60 feature groups | Trace points are candidates from static evidence. Repository Lens installs no runtime instrumentation and cannot prove which path executes in production. |
| features/ | one page and one context pack per group | Each group page lists the evidence the scan found and its diagnostics; an empty section means nothing was found, not that nothing exists. |

## Feature groups

- [about](features/about.md) ([context](features/about.context.json)): 1 page, 0 endpoints, 0 stores
- [absences](features/absences.md) ([context](features/absences.context.json)): 0 pages, 2 endpoints, 7 stores
- [academic](features/academic.md) ([context](features/academic.context.json)): 0 pages, 61 endpoints, 36 stores
- [admin](features/admin.md) ([context](features/admin.context.json)): 19 pages, 0 endpoints, 17 stores
- [assessment-export](features/assessment-export.md) ([context](features/assessment-export.context.json)): 0 pages, 1 endpoint, 1 store
- [assessment-grid](features/assessment-grid.md) ([context](features/assessment-grid.context.json)): 0 pages, 1 endpoint, 3 stores
- [assessment-kpis](features/assessment-kpis.md) ([context](features/assessment-kpis.context.json)): 0 pages, 1 endpoint, 4 stores
- [assessment-levels](features/assessment-levels.md) ([context](features/assessment-levels.context.json)): 0 pages, 6 endpoints, 4 stores
- [assessments](features/assessments.md) ([context](features/assessments.context.json)): 0 pages, 2 endpoints, 5 stores
- [auth](features/auth.md) ([context](features/auth.context.json)): 0 pages, 3 endpoints, 4 stores
- [award-redemptions](features/award-redemptions.md) ([context](features/award-redemptions.context.json)): 0 pages, 3 endpoints, 6 stores
- [awards](features/awards.md) ([context](features/awards.context.json)): 0 pages, 6 endpoints, 7 stores
- [catchups](features/catchups.md) ([context](features/catchups.context.json)): 0 pages, 1 endpoint, 13 stores
- [consents](features/consents.md) ([context](features/consents.context.json)): 0 pages, 2 endpoints, 3 stores
- [contact](features/contact.md) ([context](features/contact.context.json)): 1 page, 0 endpoints, 0 stores
- [courses](features/courses.md) ([context](features/courses.context.json)): 3 pages, 1 endpoint, 3 stores
- [dashboard](features/dashboard.md) ([context](features/dashboard.context.json)): 84 pages, 0 endpoints, 54 stores
- [docs](features/docs.md) ([context](features/docs.context.json)): 2 pages, 0 endpoints, 0 stores
- [exercises](features/exercises.md) ([context](features/exercises.context.json)): 0 pages, 4 endpoints, 7 stores
- [families](features/families.md) ([context](features/families.context.json)): 0 pages, 2 endpoints, 3 stores
- [features](features/features.md) ([context](features/features.context.json)): 2 pages, 0 endpoints, 0 stores
- [finance](features/finance.md) ([context](features/finance.context.json)): 0 pages, 13 endpoints, 8 stores
- [forgot-password](features/forgot-password.md) ([context](features/forgot-password.context.json)): 1 page, 0 endpoints, 0 stores
- [gamification](features/gamification.md) ([context](features/gamification.context.json)): 0 pages, 2 endpoints, 7 stores
- [governance](features/governance.md) ([context](features/governance.context.json)): 0 pages, 3 endpoints, 9 stores
- [group-goals](features/group-goals.md) ([context](features/group-goals.context.json)): 0 pages, 1 endpoint, 3 stores
- [health](features/health.md) ([context](features/health.context.json)): 0 pages, 1 endpoint, 0 stores
- [help-requests](features/help-requests.md) ([context](features/help-requests.context.json)): 0 pages, 1 endpoint, 0 stores
- [home](features/home.md) ([context](features/home.context.json)): 1 page, 0 endpoints, 0 stores
- [homework](features/homework.md) ([context](features/homework.context.json)): 0 pages, 1 endpoint, 0 stores
- [invitations](features/invitations.md) ([context](features/invitations.context.json)): 0 pages, 1 endpoint, 3 stores
- [invite](features/invite.md) ([context](features/invite.context.json)): 1 page, 0 endpoints, 1 store
- [lesson-builder](features/lesson-builder.md) ([context](features/lesson-builder.context.json)): 0 pages, 1 endpoint, 4 stores
- [lesson-marking-queue](features/lesson-marking-queue.md) ([context](features/lesson-marking-queue.context.json)): 0 pages, 1 endpoint, 1 store
- [lesson-plans](features/lesson-plans.md) ([context](features/lesson-plans.context.json)): 0 pages, 1 endpoint, 1 store
- [lessons](features/lessons.md) ([context](features/lessons.context.json)): 0 pages, 6 endpoints, 5 stores
- [login](features/login.md) ([context](features/login.context.json)): 1 page, 0 endpoints, 0 stores
- [marking-queue](features/marking-queue.md) ([context](features/marking-queue.context.json)): 0 pages, 4 endpoints, 23 stores
- [notifications](features/notifications.md) ([context](features/notifications.context.json)): 0 pages, 5 endpoints, 1 store
- [people](features/people.md) ([context](features/people.context.json)): 0 pages, 4 endpoints, 7 stores
- [privacy](features/privacy.md) ([context](features/privacy.context.json)): 1 page, 0 endpoints, 0 stores
- [promotion-tests](features/promotion-tests.md) ([context](features/promotion-tests.context.json)): 0 pages, 6 endpoints, 11 stores
- [recordings](features/recordings.md) ([context](features/recordings.context.json)): 0 pages, 1 endpoint, 0 stores
- [rooms](features/rooms.md) ([context](features/rooms.context.json)): 0 pages, 1 endpoint, 0 stores
- [sessions](features/sessions.md) ([context](features/sessions.context.json)): 0 pages, 5 endpoints, 10 stores
- [skill-checks](features/skill-checks.md) ([context](features/skill-checks.context.json)): 0 pages, 1 endpoint, 6 stores
- [skill-steps](features/skill-steps.md) ([context](features/skill-steps.context.json)): 0 pages, 1 endpoint, 3 stores
- [staff](features/staff.md) ([context](features/staff.context.json)): 0 pages, 1 endpoint, 3 stores
- [student-goals](features/student-goals.md) ([context](features/student-goals.context.json)): 0 pages, 5 endpoints, 6 stores
- [student-lessons](features/student-lessons.md) ([context](features/student-lessons.context.json)): 0 pages, 2 endpoints, 6 stores
- [student-placements](features/student-placements.md) ([context](features/student-placements.context.json)): 0 pages, 7 endpoints, 20 stores
- [student-traits](features/student-traits.md) ([context](features/student-traits.context.json)): 0 pages, 2 endpoints, 4 stores
- [students](features/students.md) ([context](features/students.context.json)): 0 pages, 4 endpoints, 7 stores
- [supervisor-overview](features/supervisor-overview.md) ([context](features/supervisor-overview.context.json)): 0 pages, 1 endpoint, 14 stores
- [support](features/support.md) ([context](features/support.context.json)): 1 page, 0 endpoints, 0 stores
- [terms](features/terms.md) ([context](features/terms.context.json)): 1 page, 0 endpoints, 0 stores
- [tickets](features/tickets.md) ([context](features/tickets.context.json)): 0 pages, 8 endpoints, 8 stores
- [tutor-notes](features/tutor-notes.md) ([context](features/tutor-notes.context.json)): 0 pages, 5 endpoints, 5 stores
- [tutor-stars](features/tutor-stars.md) ([context](features/tutor-stars.context.json)): 0 pages, 2 endpoints, 6 stores
- [users](features/users.md) ([context](features/users.context.json)): 0 pages, 4 endpoints, 1 store
