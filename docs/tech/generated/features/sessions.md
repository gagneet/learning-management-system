<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: sessions

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("sessions"))
    m1["API"]
      m2["GET /api/sessions/#123;id#125;"]
      m3["GET /api/sessions/#123;id#125;/students"]
      m4["PATCH /api/sessions/#123;id#125;/students/#123;studentId#125;"]
      m5["POST /api/sessions/#123;id#125;/video/create"]
      m6["PUT /api/sessions/#123;id#125;"]
      m7["POST /api/sessions/#123;id#125;/attendance"]
      m8["POST /api/sessions/#123;id#125;/students"]
      m9["PATCH /api/sessions/#123;id#125;/mode"]
      m10["GET /api/sessions/#123;id#125;/video/recording"]
      m11["DELETE /api/sessions/#123;id#125;/video/create"]
      m12["GET /api/sessions/#123;id#125;/video/token"]
      m13["DELETE /api/sessions/#123;id#125;/video/recording"]
      m14["DELETE /api/sessions/#123;id#125;/students/#123;studentId#125;"]
      m15["POST /api/sessions/#123;id#125;/video/recording"]
      m16["POST /api/sessions/create (no handler)"]
    m17["Code: router"]
      m18["app/api/sessions/#91;id#93;/attendance/route.ts"]
      m19["app/api/sessions/#91;id#93;/mode/route.ts"]
      m20["app/api/sessions/#91;id#93;/route.ts"]
      m21["app/api/sessions/#91;id#93;/students/#91;studentId#93;/route.ts"]
      m22["app/api/sessions/#91;id#93;/students/route.ts"]
      m23["app/api/sessions/#91;id#93;/video/create/route.ts"]
      m24["app/api/sessions/#91;id#93;/video/recording/route.ts"]
      m25["app/api/sessions/#91;id#93;/video/token/route.ts"]
    m26["Code: service"]
      m27["app/api/academic/sessions/#91;sessionId#93;/attendance/route.ts"]
      m28["app/api/academic/sessions/#91;sessionId#93;/mode/route.ts"]
      m29["app/api/academic/sessions/#91;sessionId#93;/route.ts"]
      m30["app/api/academic/sessions/#91;sessionId#93;/students/route.ts"]
      m31["lib/audit.ts"]
      m32["lib/catchups.ts"]
      m33["lib/tutoring/session-capacity.ts"]
    m34["Code: model"]
      m35["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m36["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m37["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m38["prisma/schema.prisma"]
    m39["Code: frontend"]
      m40["app/dashboard/tutor/planner/SessionPlannerClient.tsx"]
      m41["app/dashboard/tutor/sessions/#91;id#93;/live/LiveSessionDashboard.tsx"]
    m42["Stores"]
      m43["Session (PostgreSQL table)"]
      m44["User (PostgreSQL table)"]
      m45["StudentSessionEnrollment (PostgreSQL table)"]
      m46["Course (PostgreSQL table)"]
      m47["Lesson (PostgreSQL table)"]
      m48["AuditEvent (PostgreSQL table)"]
      m49["AttendanceRecord (PostgreSQL table)"]
      m50["CatchUpPackage (PostgreSQL table)"]
      m51["Center (PostgreSQL table)"]
      m52["VideoRecording (PostgreSQL table)"]
      m53["VideoParticipant (PostgreSQL table)"]
    m54["Gaps"]
      m55["API_METHOD_MISMATCH POST /api/sessions/create"]
      m56["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/attendan"]
      m57["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/mode/rou"]
      m58["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/route.ts"]
      m59["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/route.ts"]
      m60["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/students"]
      m61["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/students"]
      m62["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/attendance/route.ts"]
      m63["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/mode/route.ts"]
      m64["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/route.ts"]
      m65["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/students/#91;studentId#93;/rou"]
      m66["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/students/#91;studentId#93;/rou"]
      m67["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/students/route.ts"]
      m68["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/students/route.ts"]
      m69["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/video/create/route.ts"]
      m70["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/video/create/route.ts"]
      m71["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/video/recording/route.ts"]
      m72["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/video/recording/route.ts"]
      m73["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/video/recording/route.ts"]
      m74["API_HANDLER_WITHOUT_STATIC_CALLER app/api/sessions/#91;id#93;/video/token/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| GET | `/api/sessions/{id}` | app/api/sessions/[id]/route.ts:7 | none found | Session, User | exact |
| GET | `/api/sessions/{id}/students` | app/api/sessions/[id]/students/route.ts:7 | none found | Session, StudentSessionEnrollment | exact |
| PATCH | `/api/sessions/{id}/students/{studentId}` | app/api/sessions/[id]/students/[studentId]/route.ts:10 | none found | AuditEvent, Course, Lesson, Session, StudentSessionEnrollment | exact |
| POST | `/api/sessions/{id}/video/create` | app/api/sessions/[id]/video/create/route.ts:12 | none found | Session | exact |
| PUT | `/api/sessions/{id}` | app/api/sessions/[id]/route.ts:17 | app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx:100 | AuditEvent, Session | exact |
| POST | `/api/sessions/{id}/attendance` | app/api/sessions/[id]/attendance/route.ts:4 | none found | AttendanceRecord, AuditEvent, CatchUpPackage, Session | exact |
| POST | `/api/sessions/{id}/students` | app/api/sessions/[id]/students/route.ts:17 | none found | AuditEvent, Center, Course, Lesson, Session, StudentSessionEnrollment, User | exact |
| PATCH | `/api/sessions/{id}/mode` | app/api/sessions/[id]/mode/route.ts:4 | none found | AuditEvent, Session | exact |
| GET | `/api/sessions/{id}/video/recording` | app/api/sessions/[id]/video/recording/route.ts:185 | none found | Session, VideoRecording | exact |
| DELETE | `/api/sessions/{id}/video/create` | app/api/sessions/[id]/video/create/route.ts:128 | none found | Session | exact |
| GET | `/api/sessions/{id}/video/token` | app/api/sessions/[id]/video/token/route.ts:12 | none found | Session, VideoParticipant | exact |
| DELETE | `/api/sessions/{id}/video/recording` | app/api/sessions/[id]/video/recording/route.ts:100 | none found | Session, VideoRecording | exact |
| DELETE | `/api/sessions/{id}/students/{studentId}` | app/api/sessions/[id]/students/[studentId]/route.ts:124 | none found | AuditEvent, Session, StudentSessionEnrollment | exact |
| POST | `/api/sessions/{id}/video/recording` | app/api/sessions/[id]/video/recording/route.ts:12 | none found | Session, VideoRecording | exact |
| POST | `/api/sessions/create` | no handler | app/dashboard/tutor/planner/SessionPlannerClient.tsx:62 |  |  |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/api/academic/sessions/[sessionId]/attendance/route.ts | service |
| app/api/academic/sessions/[sessionId]/mode/route.ts | service |
| app/api/academic/sessions/[sessionId]/route.ts | service |
| app/api/academic/sessions/[sessionId]/students/route.ts | service |
| app/api/sessions/[id]/attendance/route.ts | router |
| app/api/sessions/[id]/mode/route.ts | router |
| app/api/sessions/[id]/route.ts | router |
| app/api/sessions/[id]/students/[studentId]/route.ts | router |
| app/api/sessions/[id]/students/route.ts | router |
| app/api/sessions/[id]/video/create/route.ts | router |
| app/api/sessions/[id]/video/recording/route.ts | router |
| app/api/sessions/[id]/video/token/route.ts | router |
| app/dashboard/tutor/planner/SessionPlannerClient.tsx | frontend |
| app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx | frontend |
| lib/audit.ts | service |
| lib/catchups.ts | service |
| lib/tutoring/session-capacity.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_METHOD_MISMATCH | warning | POST /api/sessions/create | POST /api/sessions/create has no handler, but the route is handled for GET, PUT, so the call gets 405 Method Not Allowed. Called from app/dashboard/tutor/planner/SessionPlannerClient.tsx:62. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/attendance/route.ts | No static frontend caller was found for POST /api/academic/sessions/{dynamic}/attendance. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/mode/route.ts | No static frontend caller was found for PATCH /api/academic/sessions/{dynamic}/mode. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/route.ts | No static frontend caller was found for GET /api/academic/sessions/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/route.ts | No static frontend caller was found for PUT /api/academic/sessions/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/students/route.ts | No static frontend caller was found for GET /api/academic/sessions/{dynamic}/students. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/students/route.ts | No static frontend caller was found for POST /api/academic/sessions/{dynamic}/students. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/attendance/route.ts | No static frontend caller was found for POST /api/sessions/{dynamic}/attendance. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/mode/route.ts | No static frontend caller was found for PATCH /api/sessions/{dynamic}/mode. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/route.ts | No static frontend caller was found for GET /api/sessions/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/students/[studentId]/route.ts | No static frontend caller was found for DELETE /api/sessions/{dynamic}/students/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/students/[studentId]/route.ts | No static frontend caller was found for PATCH /api/sessions/{dynamic}/students/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/students/route.ts | No static frontend caller was found for GET /api/sessions/{dynamic}/students. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/students/route.ts | No static frontend caller was found for POST /api/sessions/{dynamic}/students. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/video/create/route.ts | No static frontend caller was found for DELETE /api/sessions/{dynamic}/video/create. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/video/create/route.ts | No static frontend caller was found for POST /api/sessions/{dynamic}/video/create. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/video/recording/route.ts | No static frontend caller was found for DELETE /api/sessions/{dynamic}/video/recording. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/video/recording/route.ts | No static frontend caller was found for GET /api/sessions/{dynamic}/video/recording. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/video/recording/route.ts | No static frontend caller was found for POST /api/sessions/{dynamic}/video/recording. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/sessions/[id]/video/token/route.ts | No static frontend caller was found for GET /api/sessions/{dynamic}/video/token. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query sessions`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `GET /api/sessions/{id}` | feature endpoint | no static caller found → GET /api/sessions/{id} → app/api/sessions/[id]/route.ts:7 → Session → User | the client and handler locations, then each store boundary | exact |
| `GET /api/sessions/{id}/students` | feature endpoint | no static caller found → GET /api/sessions/{id}/students → app/api/sessions/[id]/students/route.ts:7 → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `PATCH /api/sessions/{id}/students/{studentId}` | feature endpoint | no static caller found → PATCH /api/sessions/{id}/students/{studentId} → app/api/sessions/[id]/students/[studentId]/route.ts:10 → AuditEvent → Course → Lesson → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `POST /api/sessions/{id}/video/create` | feature endpoint | no static caller found → POST /api/sessions/{id}/video/create → app/api/sessions/[id]/video/create/route.ts:12 → Session | the client and handler locations, then each store boundary | exact |
| `PUT /api/sessions/{id}` | feature endpoint | app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx:100 → PUT /api/sessions/{id} → app/api/sessions/[id]/route.ts:17 → AuditEvent → Session | the client and handler locations, then each store boundary | exact |
| `POST /api/sessions/{id}/attendance` | feature endpoint | no static caller found → POST /api/sessions/{id}/attendance → app/api/sessions/[id]/attendance/route.ts:4 → AttendanceRecord → AuditEvent → CatchUpPackage → Session | the client and handler locations, then each store boundary | exact |
| `POST /api/sessions/{id}/students` | feature endpoint | no static caller found → POST /api/sessions/{id}/students → app/api/sessions/[id]/students/route.ts:17 → AuditEvent → Center → Course → Lesson → Session → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/sessions/{id}/mode` | feature endpoint | no static caller found → PATCH /api/sessions/{id}/mode → app/api/sessions/[id]/mode/route.ts:4 → AuditEvent → Session | the client and handler locations, then each store boundary | exact |
| `GET /api/sessions/{id}/video/recording` | feature endpoint | no static caller found → GET /api/sessions/{id}/video/recording → app/api/sessions/[id]/video/recording/route.ts:185 → Session → VideoRecording | the client and handler locations, then each store boundary | exact |
| `DELETE /api/sessions/{id}/video/create` | feature endpoint | no static caller found → DELETE /api/sessions/{id}/video/create → app/api/sessions/[id]/video/create/route.ts:128 → Session | the client and handler locations, then each store boundary | exact |
| `GET /api/sessions/{id}/video/token` | feature endpoint | no static caller found → GET /api/sessions/{id}/video/token → app/api/sessions/[id]/video/token/route.ts:12 → Session → VideoParticipant | the client and handler locations, then each store boundary | exact |
| `DELETE /api/sessions/{id}/video/recording` | feature endpoint | no static caller found → DELETE /api/sessions/{id}/video/recording → app/api/sessions/[id]/video/recording/route.ts:100 → Session → VideoRecording | the client and handler locations, then each store boundary | exact |
| `DELETE /api/sessions/{id}/students/{studentId}` | feature endpoint | no static caller found → DELETE /api/sessions/{id}/students/{studentId} → app/api/sessions/[id]/students/[studentId]/route.ts:124 → AuditEvent → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `POST /api/sessions/{id}/video/recording` | feature endpoint | no static caller found → POST /api/sessions/{id}/video/recording → app/api/sessions/[id]/video/recording/route.ts:12 → Session → VideoRecording | the client and handler locations, then each store boundary | exact |
| `POST /api/sessions/create` | feature endpoint | app/dashboard/tutor/planner/SessionPlannerClient.tsx:62 → POST /api/sessions/create → no handler found | route registration and HTTP method | unresolved |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
