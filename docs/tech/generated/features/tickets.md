<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: tickets

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("tickets"))
    m1["API"]
      m2["POST /api/tickets/#123;id#125;/escalate"]
      m3["GET /api/tickets/#123;id#125;/comments"]
      m4["POST /api/tickets/#123;id#125;/comments"]
      m5["GET /api/tickets/#123;id#125;"]
      m6["GET /api/tickets"]
      m7["PUT /api/tickets/#123;id#125;"]
      m8["POST /api/tickets"]
      m9["DELETE /api/tickets/#123;id#125;"]
    m10["Code: router"]
      m11["app/api/tickets/#91;id#93;/comments/route.ts"]
      m12["app/api/tickets/#91;id#93;/escalate/route.ts"]
      m13["app/api/tickets/#91;id#93;/route.ts"]
      m14["app/api/tickets/route.ts"]
    m15["Code: service"]
      m16["lib/audit.ts"]
    m17["Code: model"]
      m18["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m19["prisma/schema.prisma"]
    m20["Code: frontend"]
      m21["components/tickets/TicketCreateForm.tsx"]
    m22["Stores"]
      m23["AuditEvent (PostgreSQL table)"]
      m24["Ticket (PostgreSQL table)"]
      m25["TicketComment (PostgreSQL table)"]
      m26["User (PostgreSQL table)"]
      m27["SLAConfig (PostgreSQL table)"]
    m28["Gaps"]
      m29["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/#91;id#93;/comments/route.ts"]
      m30["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/#91;id#93;/comments/route.ts"]
      m31["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/#91;id#93;/escalate/route.ts"]
      m32["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/#91;id#93;/route.ts"]
      m33["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/#91;id#93;/route.ts"]
      m34["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/#91;id#93;/route.ts"]
      m35["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/tickets/{id}/escalate` | app/api/tickets/[id]/escalate/route.ts:21 | none found | AuditEvent, Ticket, TicketComment | exact |
| GET | `/api/tickets/{id}/comments` | app/api/tickets/[id]/comments/route.ts:22 | none found | Ticket, TicketComment | exact |
| POST | `/api/tickets/{id}/comments` | app/api/tickets/[id]/comments/route.ts:84 | none found | AuditEvent, Ticket, TicketComment | exact |
| GET | `/api/tickets/{id}` | app/api/tickets/[id]/route.ts:24 | none found | Ticket | exact |
| GET | `/api/tickets` | app/api/tickets/route.ts:31 | none found | Ticket | exact |
| PUT | `/api/tickets/{id}` | app/api/tickets/[id]/route.ts:100 | none found | AuditEvent, Ticket, User | exact |
| POST | `/api/tickets` | app/api/tickets/route.ts:128 | components/tickets/TicketCreateForm.tsx:23 | AuditEvent, SLAConfig, Ticket | exact |
| DELETE | `/api/tickets/{id}` | app/api/tickets/[id]/route.ts:221 | none found | AuditEvent, Ticket | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/tickets/[id]/comments/route.ts | router |
| app/api/tickets/[id]/escalate/route.ts | router |
| app/api/tickets/[id]/route.ts | router |
| app/api/tickets/route.ts | router |
| components/tickets/TicketCreateForm.tsx | frontend |
| lib/audit.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/tickets/[id]/comments/route.ts | No static frontend caller was found for GET /api/tickets/{dynamic}/comments. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/tickets/[id]/comments/route.ts | No static frontend caller was found for POST /api/tickets/{dynamic}/comments. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/tickets/[id]/escalate/route.ts | No static frontend caller was found for POST /api/tickets/{dynamic}/escalate. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/tickets/[id]/route.ts | No static frontend caller was found for DELETE /api/tickets/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/tickets/[id]/route.ts | No static frontend caller was found for GET /api/tickets/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/tickets/[id]/route.ts | No static frontend caller was found for PUT /api/tickets/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/tickets/route.ts | No static frontend caller was found for GET /api/tickets. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query tickets`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/tickets/{id}/escalate` | feature endpoint | no static caller found → POST /api/tickets/{id}/escalate → app/api/tickets/[id]/escalate/route.ts:21 → AuditEvent → Ticket → TicketComment | the client and handler locations, then each store boundary | exact |
| `GET /api/tickets/{id}/comments` | feature endpoint | no static caller found → GET /api/tickets/{id}/comments → app/api/tickets/[id]/comments/route.ts:22 → Ticket → TicketComment | the client and handler locations, then each store boundary | exact |
| `POST /api/tickets/{id}/comments` | feature endpoint | no static caller found → POST /api/tickets/{id}/comments → app/api/tickets/[id]/comments/route.ts:84 → AuditEvent → Ticket → TicketComment | the client and handler locations, then each store boundary | exact |
| `GET /api/tickets/{id}` | feature endpoint | no static caller found → GET /api/tickets/{id} → app/api/tickets/[id]/route.ts:24 → Ticket | the client and handler locations, then each store boundary | exact |
| `GET /api/tickets` | feature endpoint | no static caller found → GET /api/tickets → app/api/tickets/route.ts:31 → Ticket | the client and handler locations, then each store boundary | exact |
| `PUT /api/tickets/{id}` | feature endpoint | no static caller found → PUT /api/tickets/{id} → app/api/tickets/[id]/route.ts:100 → AuditEvent → Ticket → User | the client and handler locations, then each store boundary | exact |
| `POST /api/tickets` | feature endpoint | components/tickets/TicketCreateForm.tsx:23 → POST /api/tickets → app/api/tickets/route.ts:128 → AuditEvent → SLAConfig → Ticket | the client and handler locations, then each store boundary | exact |
| `DELETE /api/tickets/{id}` | feature endpoint | no static caller found → DELETE /api/tickets/{id} → app/api/tickets/[id]/route.ts:221 → AuditEvent → Ticket | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
