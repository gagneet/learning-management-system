<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: docs

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("docs"))
    m1["Pages"]
      m2["/docs/#123;role#125;"]
      m3["/docs"]
    m4["Code: frontend"]
      m5["app/docs/#91;role#93;/page.tsx"]
      m6["app/docs/page.tsx"]
```

## Endpoints

None found.

## Pages

| Route | File |
|---|---|
| `/docs/{role}` | app/docs/[role]/page.tsx |
| `/docs` | app/docs/page.tsx |

## Files by layer

| File | Layer |
|---|---|
| app/docs/[role]/page.tsx | frontend |
| app/docs/page.tsx | frontend |

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query docs`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

No request path was found for this group.

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
