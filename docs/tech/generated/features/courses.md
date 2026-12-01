<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: courses

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("courses"))
    m1["Pages"]
      m2["/courses/#123;slug#125;"]
      m3["/courses/#123;slug#125;/lessons/#123;lessonId#125;"]
      m4["/courses"]
    m5["Code: model"]
      m6["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m7["prisma/schema.prisma"]
    m8["Code: frontend"]
      m9["app/courses/#91;slug#93;/lessons/#91;lessonId#93;/page.tsx"]
      m10["app/courses/#91;slug#93;/page.tsx"]
      m11["app/courses/page.tsx"]
    m12["Stores"]
      m13["Course (PostgreSQL table)"]
      m14["Lesson (PostgreSQL table)"]
```

## Endpoints

None found.

## Pages

| Route | File |
|---|---|
| `/courses/{slug}` | app/courses/[slug]/page.tsx |
| `/courses/{slug}/lessons/{lessonId}` | app/courses/[slug]/lessons/[lessonId]/page.tsx |
| `/courses` | app/courses/page.tsx |

## Files by layer

| File | Layer |
|---|---|
| app/courses/[slug]/lessons/[lessonId]/page.tsx | frontend |
| app/courses/[slug]/page.tsx | frontend |
| app/courses/page.tsx | frontend |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query courses`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

No request path was found for this group.

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
