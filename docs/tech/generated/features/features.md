<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: features

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("features"))
    m1["Pages"]
      m2["/features/course-management"]
      m3["/features"]
      m4["/features/gamification"]
      m5["/features/academic-intelligence"]
      m6["/features/multi-centre"]
      m7["/features/role-based-access"]
      m8["/features/financial-tracking"]
      m9["/features/live-sessions"]
    m10["Code: frontend"]
      m11["app/features/academic-intelligence/page.tsx"]
      m12["app/features/course-management/page.tsx"]
      m13["app/features/financial-tracking/page.tsx"]
      m14["app/features/gamification/page.tsx"]
      m15["app/features/live-sessions/page.tsx"]
      m16["app/features/multi-centre/page.tsx"]
      m17["app/features/page.tsx"]
      m18["app/features/role-based-access/page.tsx"]
```

## Endpoints

None found.

## Pages

| Route | File |
|---|---|
| `/features/course-management` | app/features/course-management/page.tsx |
| `/features` | app/features/page.tsx |
| `/features/gamification` | app/features/gamification/page.tsx |
| `/features/academic-intelligence` | app/features/academic-intelligence/page.tsx |
| `/features/multi-centre` | app/features/multi-centre/page.tsx |
| `/features/role-based-access` | app/features/role-based-access/page.tsx |
| `/features/financial-tracking` | app/features/financial-tracking/page.tsx |
| `/features/live-sessions` | app/features/live-sessions/page.tsx |

## Files by layer

| File | Layer |
|---|---|
| app/features/academic-intelligence/page.tsx | frontend |
| app/features/course-management/page.tsx | frontend |
| app/features/financial-tracking/page.tsx | frontend |
| app/features/gamification/page.tsx | frontend |
| app/features/live-sessions/page.tsx | frontend |
| app/features/multi-centre/page.tsx | frontend |
| app/features/page.tsx | frontend |
| app/features/role-based-access/page.tsx | frontend |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query features`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

No request path was found for this group.

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
