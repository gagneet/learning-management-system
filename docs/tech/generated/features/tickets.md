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
      m6["GET /api/v1/tickets"]
      m7["GET /api/tickets"]
      m8["PUT /api/tickets/#123;id#125;"]
      m9["POST /api/tickets"]
      m10["DELETE /api/tickets/#123;id#125;"]
    m11["Code: router"]
      m12["app/api/tickets/#91;id#93;/comments/route.ts"]
      m13["app/api/tickets/#91;id#93;/escalate/route.ts"]
      m14["app/api/tickets/#91;id#93;/route.ts"]
      m15["app/api/tickets/route.ts"]
      m16["app/api/v1/tickets/route.ts"]
    m17["Code: service"]
      m18["lib/audit.ts"]
    m19["Code: model"]
      m20["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m21["prisma/schema.prisma"]
    m22["Code: frontend"]
      m23["components/tickets/TicketCreateForm.tsx"]
    m24["Stores"]
      m25["AuditEvent (PostgreSQL table)"]
      m26["Ticket (PostgreSQL table)"]
      m27["TicketComment (PostgreSQL table)"]
      m28["User (PostgreSQL table)"]
      m29["SLAConfig (PostgreSQL table)"]
    m30["Gaps"]
      m31["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/#91;id#93;/comments/route.ts"]
      m32["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/#91;id#93;/comments/route.ts"]
      m33["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/#91;id#93;/escalate/route.ts"]
      m34["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/#91;id#93;/route.ts"]
      m35["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/#91;id#93;/route.ts"]
      m36["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/#91;id#93;/route.ts"]
      m37["API_HANDLER_WITHOUT_STATIC_CALLER app/api/tickets/route.ts"]
      m38["API_HANDLER_WITHOUT_STATIC_CALLER app/api/v1/tickets/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| POST | `/api/tickets/{id}/escalate` | app/api/tickets/[id]/escalate/route.ts:20 | none found | AuditEvent, Ticket, TicketComment | exact |
| GET | `/api/tickets/{id}/comments` | app/api/tickets/[id]/comments/route.ts:21 | none found | Ticket, TicketComment | exact |
| POST | `/api/tickets/{id}/comments` | app/api/tickets/[id]/comments/route.ts:83 | none found | AuditEvent, Ticket, TicketComment | exact |
| GET | `/api/tickets/{id}` | app/api/tickets/[id]/route.ts:22 | none found | Ticket | exact |
| GET | `/api/v1/tickets` | app/api/v1/tickets/route.ts:8 | none found | Ticket | exact |
| GET | `/api/tickets` | app/api/tickets/route.ts:28 | none found | Ticket | exact |
| PUT | `/api/tickets/{id}` | app/api/tickets/[id]/route.ts:112 | none found | AuditEvent, Ticket, User | exact |
| POST | `/api/tickets` | app/api/tickets/route.ts:117 | components/tickets/TicketCreateForm.tsx:20 | AuditEvent, SLAConfig, Ticket | exact |
| DELETE | `/api/tickets/{id}` | app/api/tickets/[id]/route.ts:233 | none found | AuditEvent, Ticket | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/tickets/[id]/comments/route.ts | router |
| app/api/tickets/[id]/escalate/route.ts | router |
| app/api/tickets/[id]/route.ts | router |
| app/api/tickets/route.ts | router |
| app/api/v1/tickets/route.ts | router |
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
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/v1/tickets/route.ts | No static frontend caller was found for GET /api/v1/tickets. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query tickets`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/tickets/{id}/escalate` | feature endpoint | no static caller found → POST /api/tickets/{id}/escalate → app/api/tickets/[id]/escalate/route.ts:20 → AuditEvent → Ticket → TicketComment | the client and handler locations, then each store boundary | exact |
| `GET /api/tickets/{id}/comments` | feature endpoint | no static caller found → GET /api/tickets/{id}/comments → app/api/tickets/[id]/comments/route.ts:21 → Ticket → TicketComment | the client and handler locations, then each store boundary | exact |
| `POST /api/tickets/{id}/comments` | feature endpoint | no static caller found → POST /api/tickets/{id}/comments → app/api/tickets/[id]/comments/route.ts:83 → AuditEvent → Ticket → TicketComment | the client and handler locations, then each store boundary | exact |
| `GET /api/tickets/{id}` | feature endpoint | no static caller found → GET /api/tickets/{id} → app/api/tickets/[id]/route.ts:22 → Ticket | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/tickets` | feature endpoint | no static caller found → GET /api/v1/tickets → app/api/v1/tickets/route.ts:8 → Ticket | the client and handler locations, then each store boundary | exact |
| `GET /api/tickets` | feature endpoint | no static caller found → GET /api/tickets → app/api/tickets/route.ts:28 → Ticket | the client and handler locations, then each store boundary | exact |
| `PUT /api/tickets/{id}` | feature endpoint | no static caller found → PUT /api/tickets/{id} → app/api/tickets/[id]/route.ts:112 → AuditEvent → Ticket → User | the client and handler locations, then each store boundary | exact |
| `POST /api/tickets` | feature endpoint | components/tickets/TicketCreateForm.tsx:20 → POST /api/tickets → app/api/tickets/route.ts:117 → AuditEvent → SLAConfig → Ticket | the client and handler locations, then each store boundary | exact |
| `DELETE /api/tickets/{id}` | feature endpoint | no static caller found → DELETE /api/tickets/{id} → app/api/tickets/[id]/route.ts:233 → AuditEvent → Ticket | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
