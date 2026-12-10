<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: rooms

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("rooms"))
    m1["API"]
      m2["DELETE /rooms/#123;param1#125; (no handler)"]
    m3["Code: frontend"]
      m4["lib/video-service.ts"]
    m5["Gaps"]
      m6["API_CALL_WITHOUT_HANDLER DELETE /rooms/#123;dynamic#125;"]
      m7["DYNAMIC_HTTP_REQUEST lib/video-service.ts:333"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| DELETE | `/rooms/{param1}` | no handler | lib/video-service.ts:186 |  |  |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| lib/video-service.ts | frontend |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_CALL_WITHOUT_HANDLER | warning | DELETE /rooms/{dynamic} | No matching backend handler was found for DELETE /rooms/{dynamic}. |
| DYNAMIC_HTTP_REQUEST | info | lib/video-service.ts:333 | GET /recordings could be served by 18 handlers, more than max_ambiguous_targets (12); the URL is too open to link. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query rooms`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `DELETE /rooms/{param1}` | feature endpoint | lib/video-service.ts:186 → DELETE /rooms/{param1} → no handler found | route registration and HTTP method | unresolved |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
