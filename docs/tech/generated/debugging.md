<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Debugging guide

Repository Lens has no production runtime path: it reads source and writes this documentation. It does not add a logger, tracing SDK, dependency, middleware or build hook to the application.

> The analysis was incomplete. Treat missing links as unknown and see index.md for the reasons.

## Start with static evidence

1. Run `repolens analyze --query <feature>` and open the bounded relationship graph.
2. Open that feature's page below and follow a request from its caller location to the handler and stores.
3. Look up an important function by name or `@functionlens:` id with `repolens lens --lookup <value>`.
4. Reproduce the failure and run the application's type checker, linter and tests alongside the static findings.

| Feature | Requests | Diagnostics | Evidence page | Query |
|---|---:|---|---|---|
| about | 0 | none found | [open](features/about.md#debugging-plan) | `repolens analyze --query about` |
| absences | 2 | none found | [open](features/absences.md#debugging-plan) | `repolens analyze --query absences` |
| academic | 58 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/academic.md#debugging-plan) | `repolens analyze --query academic` |
| admin | 29 | none found | [open](features/admin.md#debugging-plan) | `repolens analyze --query admin` |
| assessment-export | 1 | none found | [open](features/assessment-export.md#debugging-plan) | `repolens analyze --query assessment-export` |
| assessment-grid | 1 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/assessment-grid.md#debugging-plan) | `repolens analyze --query assessment-grid` |
| assessment-kpis | 1 | none found | [open](features/assessment-kpis.md#debugging-plan) | `repolens analyze --query assessment-kpis` |
| assessment-levels | 6 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/assessment-levels.md#debugging-plan) | `repolens analyze --query assessment-levels` |
| assessments | 2 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/assessments.md#debugging-plan) | `repolens analyze --query assessments` |
| auth | 3 | DYNAMIC_HTTP_REQUEST | [open](features/auth.md#debugging-plan) | `repolens analyze --query auth` |
| award-redemptions | 3 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/award-redemptions.md#debugging-plan) | `repolens analyze --query award-redemptions` |
| awards | 6 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/awards.md#debugging-plan) | `repolens analyze --query awards` |
| catchups | 1 | none found | [open](features/catchups.md#debugging-plan) | `repolens analyze --query catchups` |
| consents | 2 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/consents.md#debugging-plan) | `repolens analyze --query consents` |
| contact | 0 | none found | [open](features/contact.md#debugging-plan) | `repolens analyze --query contact` |
| courses | 1 | none found | [open](features/courses.md#debugging-plan) | `repolens analyze --query courses` |
| dashboard | 49 | none found | [open](features/dashboard.md#debugging-plan) | `repolens analyze --query dashboard` |
| docs | 0 | none found | [open](features/docs.md#debugging-plan) | `repolens analyze --query docs` |
| exercises | 4 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/exercises.md#debugging-plan) | `repolens analyze --query exercises` |
| families | 2 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/families.md#debugging-plan) | `repolens analyze --query families` |
| features | 0 | none found | [open](features/features.md#debugging-plan) | `repolens analyze --query features` |
| finance | 13 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/finance.md#debugging-plan) | `repolens analyze --query finance` |
| forgot-password | 1 | none found | [open](features/forgot-password.md#debugging-plan) | `repolens analyze --query forgot-password` |
| gamification | 2 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/gamification.md#debugging-plan) | `repolens analyze --query gamification` |
| governance | 3 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/governance.md#debugging-plan) | `repolens analyze --query governance` |
| group-goals | 1 | none found | [open](features/group-goals.md#debugging-plan) | `repolens analyze --query group-goals` |
| health | 1 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/health.md#debugging-plan) | `repolens analyze --query health` |
| help-requests | 1 | API_CALL_WITHOUT_HANDLER | [open](features/help-requests.md#debugging-plan) | `repolens analyze --query help-requests` |
| home | 0 | none found | [open](features/home.md#debugging-plan) | `repolens analyze --query home` |
| homework | 4 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/homework.md#debugging-plan) | `repolens analyze --query homework` |
| invitations | 1 | none found | [open](features/invitations.md#debugging-plan) | `repolens analyze --query invitations` |
| invite | 1 | none found | [open](features/invite.md#debugging-plan) | `repolens analyze --query invite` |
| lesson-builder | 1 | none found | [open](features/lesson-builder.md#debugging-plan) | `repolens analyze --query lesson-builder` |
| lesson-marking-queue | 1 | none found | [open](features/lesson-marking-queue.md#debugging-plan) | `repolens analyze --query lesson-marking-queue` |
| lesson-plans | 1 | none found | [open](features/lesson-plans.md#debugging-plan) | `repolens analyze --query lesson-plans` |
| lessons | 6 | API_HANDLER_WITHOUT_STATIC_CALLER, DYNAMIC_HTTP_REQUEST | [open](features/lessons.md#debugging-plan) | `repolens analyze --query lessons` |
| login | 0 | none found | [open](features/login.md#debugging-plan) | `repolens analyze --query login` |
| marking-queue | 4 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/marking-queue.md#debugging-plan) | `repolens analyze --query marking-queue` |
| notifications | 5 | none found | [open](features/notifications.md#debugging-plan) | `repolens analyze --query notifications` |
| people | 5 | DYNAMIC_HTTP_REQUEST | [open](features/people.md#debugging-plan) | `repolens analyze --query people` |
| privacy | 0 | none found | [open](features/privacy.md#debugging-plan) | `repolens analyze --query privacy` |
| promotion-tests | 6 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/promotion-tests.md#debugging-plan) | `repolens analyze --query promotion-tests` |
| recordings | 1 | API_CALL_WITHOUT_HANDLER, DYNAMIC_HTTP_REQUEST | [open](features/recordings.md#debugging-plan) | `repolens analyze --query recordings` |
| rooms | 1 | API_CALL_WITHOUT_HANDLER, DYNAMIC_HTTP_REQUEST | [open](features/rooms.md#debugging-plan) | `repolens analyze --query rooms` |
| sessions | 5 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/sessions.md#debugging-plan) | `repolens analyze --query sessions` |
| skill-checks | 1 | none found | [open](features/skill-checks.md#debugging-plan) | `repolens analyze --query skill-checks` |
| skill-steps | 1 | none found | [open](features/skill-steps.md#debugging-plan) | `repolens analyze --query skill-steps` |
| staff | 1 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/staff.md#debugging-plan) | `repolens analyze --query staff` |
| student-goals | 5 | API_HANDLER_WITHOUT_STATIC_CALLER, DYNAMIC_HTTP_REQUEST | [open](features/student-goals.md#debugging-plan) | `repolens analyze --query student-goals` |
| student-lessons | 2 | API_HANDLER_WITHOUT_STATIC_CALLER, DYNAMIC_HTTP_REQUEST | [open](features/student-lessons.md#debugging-plan) | `repolens analyze --query student-lessons` |
| student-placements | 7 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/student-placements.md#debugging-plan) | `repolens analyze --query student-placements` |
| student-traits | 2 | API_HANDLER_WITHOUT_STATIC_CALLER, DYNAMIC_HTTP_REQUEST | [open](features/student-traits.md#debugging-plan) | `repolens analyze --query student-traits` |
| students | 4 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/students.md#debugging-plan) | `repolens analyze --query students` |
| supervisor-overview | 1 | none found | [open](features/supervisor-overview.md#debugging-plan) | `repolens analyze --query supervisor-overview` |
| support | 0 | none found | [open](features/support.md#debugging-plan) | `repolens analyze --query support` |
| terms | 0 | none found | [open](features/terms.md#debugging-plan) | `repolens analyze --query terms` |
| tickets | 8 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/tickets.md#debugging-plan) | `repolens analyze --query tickets` |
| tutor-notes | 5 | API_HANDLER_WITHOUT_STATIC_CALLER, DYNAMIC_HTTP_REQUEST | [open](features/tutor-notes.md#debugging-plan) | `repolens analyze --query tutor-notes` |
| tutor-stars | 2 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/tutor-stars.md#debugging-plan) | `repolens analyze --query tutor-stars` |
| users | 4 | API_HANDLER_WITHOUT_STATIC_CALLER | [open](features/users.md#debugging-plan) | `repolens analyze --query users` |

## If runtime telemetry is still needed

Add it deliberately at the client, route-handler and store boundaries listed on each feature page. Carry one trace or request id through the chain and record the route template, HTTP method, status, duration, error class and store operation.

Keep production cost bounded: enable detailed diagnostics through configuration, sample successful requests, retain errors, batch exports and measure overhead under representative load. Redact at the instrumentation boundary; do not record bodies, authorization headers, cookies or secrets.

Repository Lens only proposes the locations. Runtime instrumentation needs framework-specific review because middleware, authorization, deployment topology and live traffic are outside static evidence.
