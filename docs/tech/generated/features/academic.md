<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: academic

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("academic"))
    m2["API"]
      m3["PUT /api/academic/centre-settings"]
      m4["GET /api/academic/homework"]
      m5["GET /api/academic/catchups"]
      m6["PATCH /api/academic/homework/#123;id#125;"]
      m7["POST /api/academic/sessions/presence"]
      m8["POST /api/academic/help-requests"]
      m9["GET /api/academic/sessions/#123;sessionId#125;"]
      m10["GET /api/academic/help-requests/#123;id#125;"]
      m11["DELETE /api/academic/sessions/#123;sessionId#125;/students/#123;studentId#125;"]
      m12["GET /api/academic/sessions/#123;sessionId#125;/students"]
      m13["POST /api/academic/sessions/manage"]
      m14["PATCH /api/academic/classes/#123;id#125;"]
      m15["POST /api/academic/catchups"]
      m16["DELETE /api/academic/classes/#123;id#125;/members"]
      m17["GET /api/academic/classes"]
      m18["GET /api/academic/tutor/my-day"]
      m19["POST /api/academic/classes"]
      m20["POST /api/academic/sessions/#123;sessionId#125;/students"]
      m21["GET /api/academic/sessions/by-date"]
      m22["POST /api/academic/classes/#123;id#125;/schedule"]
      m23["POST /api/academic/sessions/#123;sessionId#125;/attendance"]
      m24["PUT /api/academic/sessions/#123;sessionId#125;"]
      m25["POST /api/academic/classes/#123;id#125;/members"]
      m26["POST /api/academic/homework"]
      m27["POST /api/academic/homework/batch"]
      m1["… 9 more in the tables below"]
    m28["Code: router"]
      m29["app/api/academic/attendance/bulk/route.ts"]
      m30["app/api/academic/catchups/route.ts"]
      m31["app/api/academic/centre-settings/route.ts"]
      m32["app/api/academic/classes/#91;id#93;/members/route.ts"]
      m33["app/api/academic/classes/#91;id#93;/route.ts"]
      m34["app/api/academic/classes/#91;id#93;/schedule/route.ts"]
      m35["app/api/academic/classes/route.ts"]
      m36["app/api/academic/help-requests/#91;id#93;/route.ts"]
      m37["app/api/academic/help-requests/route.ts"]
      m38["app/api/academic/homework/#91;id#93;/route.ts"]
      m39["app/api/academic/homework/batch/route.ts"]
      m40["app/api/academic/homework/route.ts"]
      m41["app/api/academic/plan-items/#91;id#93;/route.ts"]
      m42["app/api/academic/sessions/#91;sessionId#93;/attendance/route.ts"]
      m43["app/api/academic/sessions/#91;sessionId#93;/mode/route.ts"]
      m44["app/api/academic/sessions/#91;sessionId#93;/route.ts"]
      m45["app/api/academic/sessions/#91;sessionId#93;/students/#91;studentId#93;/route.ts"]
      m46["app/api/academic/sessions/#91;sessionId#93;/students/route.ts"]
      m47["app/api/academic/sessions/by-date/route.ts"]
      m48["app/api/academic/sessions/manage/route.ts"]
      m49["app/api/academic/sessions/presence/route.ts"]
      m50["app/api/academic/tutor/my-day/route.ts"]
    m51["Code: service"]
      m52["lib/academic/route-helpers.ts"]
      m53["lib/academic/tutor-actions.ts"]
      m54["lib/audit.ts"]
      m55["lib/catchups.ts"]
      m56["lib/tutoring/session-capacity.ts"]
      m57["lib/tutoring/session-plan.ts"]
      m58["lib/tutoring/work-record.ts"]
    m59["Code: model"]
      m60["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m61["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m62["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m63["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m64["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m65["prisma/migrations/20261201040000_work_record/migration.sql"]
      m66["prisma/migrations/20261201050000_session_plan/migration.sql"]
      m67["prisma/schema.prisma"]
    m68["Code: frontend"]
      m69["app/admin/classes/#91;id#93;/edit/EditClassForm.tsx"]
      m70["app/admin/classes/#91;id#93;/edit/StudentManagement.tsx"]
      m71["app/admin/classes/#91;id#93;/schedule/ScheduleRuleForm.tsx"]
      m72["app/admin/classes/create/CreateClassForm.tsx"]
      m73["app/dashboard/tutor/attendance/#91;sessionId#93;/AttendanceMarkingClient.tsx"]
      m74["app/dashboard/tutor/my-day/MyDayClient.tsx"]
      m75["components/tutoring/PlanEditor.tsx"]
      m76["components/tutoring/PlanSessionForm.tsx"]
      m77["components/tutoring/PresenceReporter.tsx"]
      m78["components/tutoring/TutoringSettingsForm.tsx"]
    m79["Stores"]
      m80["AuditEvent (PostgreSQL table)"]
      m81["Center (PostgreSQL table)"]
      m82["User (PostgreSQL table)"]
      m83["HomeworkAssignment (PostgreSQL table)"]
      m84["CatchUpPackage (PostgreSQL table)"]
      m85["XPTransaction (PostgreSQL table)"]
      m86["GamificationProfile (PostgreSQL table)"]
      m87["StudentSessionEnrollment (PostgreSQL table)"]
      m88["SessionPresenceLog (PostgreSQL table)"]
      m89["HelpRequest (PostgreSQL table)"]
      m90["ActivityLog (PostgreSQL table)"]
      m91["Session (PostgreSQL table)"]
      m92["ClassCohort (PostgreSQL table)"]
      m93["StudentAgeAssessment (PostgreSQL table)"]
      m94["AgeAssessmentLesson (PostgreSQL table)"]
      m95["SessionPlanItem (PostgreSQL table)"]
      m96["AttendanceRecord (PostgreSQL table)"]
      m97["ClassMembership (PostgreSQL table)"]
      m98["Enrollment (PostgreSQL table)"]
      m99["ExerciseAttempt (PostgreSQL table)"]
      m100["Course (PostgreSQL table)"]
      m101["Lesson (PostgreSQL table)"]
      m102["ClassScheduleRule (PostgreSQL table)"]
      m103["Exercise (PostgreSQL table)"]
    m104["Gaps"]
      m105["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/catchups/route.ts"]
      m106["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/catchups/route.ts"]
      m107["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/centre-settings/route.ts"]
      m108["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/classes/#91;id#93;/schedule/route.t"]
      m109["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/classes/route.ts"]
      m110["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/help-requests/#91;id#93;/route.ts"]
      m111["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/help-requests/#91;id#93;/route.ts"]
      m112["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/help-requests/route.ts"]
      m113["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/help-requests/route.ts"]
      m114["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/homework/#91;id#93;/route.ts"]
      m115["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/homework/#91;id#93;/route.ts"]
      m116["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/homework/batch/route.ts"]
      m117["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/homework/route.ts"]
      m118["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/homework/route.ts"]
      m119["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/attendan"]
      m120["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/mode/rou"]
      m121["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/route.ts"]
      m122["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/route.ts"]
      m123["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/students"]
      m124["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/students"]
      m125["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/students"]
      m126["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/students"]
      m127["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/by-date/route.ts"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PUT | `/api/academic/centre-settings` | app/api/academic/centre-settings/route.ts:37 | components/tutoring/TutoringSettingsForm.tsx:37 | AuditEvent, Center | exact |
| GET | `/api/academic/homework` | app/api/academic/homework/route.ts:9 | none found | HomeworkAssignment, User | exact |
| GET | `/api/academic/catchups` | app/api/academic/catchups/route.ts:11 | none found | CatchUpPackage, User | exact |
| PATCH | `/api/academic/homework/{id}` | app/api/academic/homework/[id]/route.ts:132 | none found | GamificationProfile, HomeworkAssignment, XPTransaction | exact |
| POST | `/api/academic/sessions/presence` | app/api/academic/sessions/presence/route.ts:20 | components/tutoring/PresenceReporter.tsx:22 | SessionPresenceLog, StudentSessionEnrollment | exact |
| POST | `/api/academic/help-requests` | app/api/academic/help-requests/route.ts:139 | none found | ActivityLog, HelpRequest, StudentSessionEnrollment | exact |
| GET | `/api/academic/sessions/{sessionId}` | app/api/academic/sessions/[sessionId]/route.ts:17 | none found | Session, User | exact |
| GET | `/api/academic/help-requests/{id}` | app/api/academic/help-requests/[id]/route.ts:15 | none found | HelpRequest | exact |
| DELETE | `/api/academic/sessions/{sessionId}/students/{studentId}` | app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts:186 | none found | AuditEvent, Session, StudentSessionEnrollment | exact |
| GET | `/api/academic/sessions/{sessionId}/students` | app/api/academic/sessions/[sessionId]/students/route.ts:18 | none found | Session, StudentSessionEnrollment | exact |
| POST | `/api/academic/sessions/manage` | app/api/academic/sessions/manage/route.ts:33 | components/tutoring/PlanSessionForm.tsx:66 | AgeAssessmentLesson, AuditEvent, Center, ClassCohort, Session, SessionPlanItem, StudentAgeAssessment, StudentSessionEnrollment, User | exact |
| PATCH | `/api/academic/classes/{id}` | app/api/academic/classes/[id]/route.ts:9 | app/admin/classes/[id]/edit/EditClassForm.tsx:38 | Center, ClassCohort, User | exact |
| POST | `/api/academic/catchups` | app/api/academic/catchups/route.ts:83 | none found | AttendanceRecord, CatchUpPackage, Session, User | exact |
| DELETE | `/api/academic/classes/{id}/members` | app/api/academic/classes/[id]/members/route.ts:80 | app/admin/classes/[id]/edit/StudentManagement.tsx:54 | ClassCohort, ClassMembership | exact |
| GET | `/api/academic/classes` | app/api/academic/classes/route.ts:12 | none found | ClassCohort | exact |
| GET | `/api/academic/tutor/my-day` | app/api/academic/tutor/my-day/route.ts:11 | app/dashboard/tutor/my-day/MyDayClient.tsx:29 | Center, Enrollment, ExerciseAttempt, HelpRequest, HomeworkAssignment, Session | exact |
| POST | `/api/academic/classes` | app/api/academic/classes/route.ts:65 | app/admin/classes/create/CreateClassForm.tsx:39 | Center, ClassCohort, User | exact |
| POST | `/api/academic/sessions/{sessionId}/students` | app/api/academic/sessions/[sessionId]/students/route.ts:110 | none found | AuditEvent, Center, Course, Lesson, Session, StudentSessionEnrollment, User | exact |
| GET | `/api/academic/sessions/by-date` | app/api/academic/sessions/by-date/route.ts:9 | none found | Center, Session | exact |
| POST | `/api/academic/classes/{id}/schedule` | app/api/academic/classes/[id]/schedule/route.ts:62 | app/admin/classes/[id]/schedule/ScheduleRuleForm.tsx:45 | Center, ClassCohort, ClassScheduleRule, Session | exact |
| POST | `/api/academic/sessions/{sessionId}/attendance` | app/api/academic/sessions/[sessionId]/attendance/route.ts:28 | none found | AttendanceRecord, AuditEvent, CatchUpPackage, Session | exact |
| PUT | `/api/academic/sessions/{sessionId}` | app/api/academic/sessions/[sessionId]/route.ts:135 | none found | AuditEvent, Session | exact |
| POST | `/api/academic/classes/{id}/members` | app/api/academic/classes/[id]/members/route.ts:9 | app/admin/classes/[id]/edit/StudentManagement.tsx:32 | ClassCohort, ClassMembership, User | exact |
| POST | `/api/academic/homework` | app/api/academic/homework/route.ts:150 | none found | AuditEvent, Course, Exercise, HomeworkAssignment, StudentSessionEnrollment, User | exact |
| POST | `/api/academic/homework/batch` | app/api/academic/homework/batch/route.ts:13 | none found | AuditEvent, Course, Exercise, HomeworkAssignment, StudentSessionEnrollment, User | exact |
| GET | `/api/academic/homework/{id}` | app/api/academic/homework/[id]/route.ts:7 | none found | HomeworkAssignment, User | exact |
| PATCH | `/api/academic/sessions/{sessionId}/mode` | app/api/academic/sessions/[sessionId]/mode/route.ts:27 | none found | AuditEvent, Session | exact |
| GET | `/api/academic/classes/{id}/schedule` | app/api/academic/classes/[id]/schedule/route.ts:18 | none found | ClassCohort, ClassScheduleRule | exact |
| GET | `/api/academic/centre-settings` | app/api/academic/centre-settings/route.ts:27 | none found | Center | exact |
| PATCH | `/api/academic/plan-items/{id}` | app/api/academic/plan-items/[id]/route.ts:24 | components/tutoring/PlanEditor.tsx:44 | ActivityLog, AuditEvent, SessionPlanItem, StudentSessionEnrollment | exact |
| PATCH | `/api/academic/help-requests/{id}` | app/api/academic/help-requests/[id]/route.ts:106 | none found | HelpRequest | exact |
| POST | `/api/academic/attendance/bulk` | app/api/academic/attendance/bulk/route.ts:25 | app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx:96 | AttendanceRecord, AuditEvent, CatchUpPackage, Session | exact |
| GET | `/api/academic/help-requests` | app/api/academic/help-requests/route.ts:15 | none found | HelpRequest, User | exact |
| PATCH | `/api/academic/sessions/{sessionId}/students/{studentId}` | app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts:10 | none found | AuditEvent, Course, Lesson, Session, StudentSessionEnrollment | exact |

## Pages

None found.

## Files by layer

| File | Layer |
|---|---|
| app/admin/classes/[id]/edit/EditClassForm.tsx | frontend |
| app/admin/classes/[id]/edit/StudentManagement.tsx | frontend |
| app/admin/classes/[id]/schedule/ScheduleRuleForm.tsx | frontend |
| app/admin/classes/create/CreateClassForm.tsx | frontend |
| app/api/academic/attendance/bulk/route.ts | router |
| app/api/academic/catchups/route.ts | router |
| app/api/academic/centre-settings/route.ts | router |
| app/api/academic/classes/[id]/members/route.ts | router |
| app/api/academic/classes/[id]/route.ts | router |
| app/api/academic/classes/[id]/schedule/route.ts | router |
| app/api/academic/classes/route.ts | router |
| app/api/academic/help-requests/[id]/route.ts | router |
| app/api/academic/help-requests/route.ts | router |
| app/api/academic/homework/[id]/route.ts | router |
| app/api/academic/homework/batch/route.ts | router |
| app/api/academic/homework/route.ts | router |
| app/api/academic/plan-items/[id]/route.ts | router |
| app/api/academic/sessions/[sessionId]/attendance/route.ts | router |
| app/api/academic/sessions/[sessionId]/mode/route.ts | router |
| app/api/academic/sessions/[sessionId]/route.ts | router |
| app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts | router |
| app/api/academic/sessions/[sessionId]/students/route.ts | router |
| app/api/academic/sessions/by-date/route.ts | router |
| app/api/academic/sessions/manage/route.ts | router |
| app/api/academic/sessions/presence/route.ts | router |
| app/api/academic/tutor/my-day/route.ts | router |
| app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx | frontend |
| app/dashboard/tutor/my-day/MyDayClient.tsx | frontend |
| components/tutoring/PlanEditor.tsx | frontend |
| components/tutoring/PlanSessionForm.tsx | frontend |
| components/tutoring/PresenceReporter.tsx | frontend |
| components/tutoring/TutoringSettingsForm.tsx | frontend |
| lib/academic/route-helpers.ts | service |
| lib/academic/tutor-actions.ts | service |
| lib/audit.ts | service |
| lib/catchups.ts | service |
| lib/tutoring/session-capacity.ts | service |
| lib/tutoring/session-plan.ts | service |
| lib/tutoring/work-record.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261201040000_work_record/migration.sql | model |
| prisma/migrations/20261201050000_session_plan/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/catchups/route.ts | No static frontend caller was found for GET /api/academic/catchups. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/catchups/route.ts | No static frontend caller was found for POST /api/academic/catchups. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/centre-settings/route.ts | No static frontend caller was found for GET /api/academic/centre-settings. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/classes/[id]/schedule/route.ts | No static frontend caller was found for GET /api/academic/classes/{dynamic}/schedule. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/classes/route.ts | No static frontend caller was found for GET /api/academic/classes. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/help-requests/[id]/route.ts | No static frontend caller was found for GET /api/academic/help-requests/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/help-requests/[id]/route.ts | No static frontend caller was found for PATCH /api/academic/help-requests/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/help-requests/route.ts | No static frontend caller was found for GET /api/academic/help-requests. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/help-requests/route.ts | No static frontend caller was found for POST /api/academic/help-requests. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/homework/[id]/route.ts | No static frontend caller was found for GET /api/academic/homework/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/homework/[id]/route.ts | No static frontend caller was found for PATCH /api/academic/homework/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/homework/batch/route.ts | No static frontend caller was found for POST /api/academic/homework/batch. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/homework/route.ts | No static frontend caller was found for GET /api/academic/homework. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/homework/route.ts | No static frontend caller was found for POST /api/academic/homework. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/attendance/route.ts | No static frontend caller was found for POST /api/academic/sessions/{dynamic}/attendance. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/mode/route.ts | No static frontend caller was found for PATCH /api/academic/sessions/{dynamic}/mode. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/route.ts | No static frontend caller was found for GET /api/academic/sessions/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/route.ts | No static frontend caller was found for PUT /api/academic/sessions/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts | No static frontend caller was found for DELETE /api/academic/sessions/{dynamic}/students/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts | No static frontend caller was found for PATCH /api/academic/sessions/{dynamic}/students/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/students/route.ts | No static frontend caller was found for GET /api/academic/sessions/{dynamic}/students. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/students/route.ts | No static frontend caller was found for POST /api/academic/sessions/{dynamic}/students. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/by-date/route.ts | No static frontend caller was found for GET /api/academic/sessions/by-date. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query academic`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PUT /api/academic/centre-settings` | feature endpoint | components/tutoring/TutoringSettingsForm.tsx:37 → PUT /api/academic/centre-settings → app/api/academic/centre-settings/route.ts:37 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/homework` | feature endpoint | no static caller found → GET /api/academic/homework → app/api/academic/homework/route.ts:9 → HomeworkAssignment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/catchups` | feature endpoint | no static caller found → GET /api/academic/catchups → app/api/academic/catchups/route.ts:11 → CatchUpPackage → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/homework/{id}` | feature endpoint | no static caller found → PATCH /api/academic/homework/{id} → app/api/academic/homework/[id]/route.ts:132 → GamificationProfile → HomeworkAssignment → XPTransaction | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/presence` | feature endpoint | components/tutoring/PresenceReporter.tsx:22 → POST /api/academic/sessions/presence → app/api/academic/sessions/presence/route.ts:20 → SessionPresenceLog → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/help-requests` | feature endpoint | no static caller found → POST /api/academic/help-requests → app/api/academic/help-requests/route.ts:139 → ActivityLog → HelpRequest → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/sessions/{sessionId}` | feature endpoint | no static caller found → GET /api/academic/sessions/{sessionId} → app/api/academic/sessions/[sessionId]/route.ts:17 → Session → User | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/help-requests/{id}` | feature endpoint | no static caller found → GET /api/academic/help-requests/{id} → app/api/academic/help-requests/[id]/route.ts:15 → HelpRequest | the client and handler locations, then each store boundary | exact |
| `DELETE /api/academic/sessions/{sessionId}/students/{studentId}` | feature endpoint | no static caller found → DELETE /api/academic/sessions/{sessionId}/students/{studentId} → app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts:186 → AuditEvent → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/sessions/{sessionId}/students` | feature endpoint | no static caller found → GET /api/academic/sessions/{sessionId}/students → app/api/academic/sessions/[sessionId]/students/route.ts:18 → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/manage` | feature endpoint | components/tutoring/PlanSessionForm.tsx:66 → POST /api/academic/sessions/manage → app/api/academic/sessions/manage/route.ts:33 → AgeAssessmentLesson → AuditEvent → Center → ClassCohort → Session → SessionPlanItem → StudentAgeAssessment → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/classes/{id}` | feature endpoint | app/admin/classes/[id]/edit/EditClassForm.tsx:38 → PATCH /api/academic/classes/{id} → app/api/academic/classes/[id]/route.ts:9 → Center → ClassCohort → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/catchups` | feature endpoint | no static caller found → POST /api/academic/catchups → app/api/academic/catchups/route.ts:83 → AttendanceRecord → CatchUpPackage → Session → User | the client and handler locations, then each store boundary | exact |
| `DELETE /api/academic/classes/{id}/members` | feature endpoint | app/admin/classes/[id]/edit/StudentManagement.tsx:54 → DELETE /api/academic/classes/{id}/members → app/api/academic/classes/[id]/members/route.ts:80 → ClassCohort → ClassMembership | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/classes` | feature endpoint | no static caller found → GET /api/academic/classes → app/api/academic/classes/route.ts:12 → ClassCohort | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/tutor/my-day` | feature endpoint | app/dashboard/tutor/my-day/MyDayClient.tsx:29 → GET /api/academic/tutor/my-day → app/api/academic/tutor/my-day/route.ts:11 → Center → Enrollment → ExerciseAttempt → HelpRequest → HomeworkAssignment → Session | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes` | feature endpoint | app/admin/classes/create/CreateClassForm.tsx:39 → POST /api/academic/classes → app/api/academic/classes/route.ts:65 → Center → ClassCohort → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/{sessionId}/students` | feature endpoint | no static caller found → POST /api/academic/sessions/{sessionId}/students → app/api/academic/sessions/[sessionId]/students/route.ts:110 → AuditEvent → Center → Course → Lesson → Session → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/sessions/by-date` | feature endpoint | no static caller found → GET /api/academic/sessions/by-date → app/api/academic/sessions/by-date/route.ts:9 → Center → Session | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes/{id}/schedule` | feature endpoint | app/admin/classes/[id]/schedule/ScheduleRuleForm.tsx:45 → POST /api/academic/classes/{id}/schedule → app/api/academic/classes/[id]/schedule/route.ts:62 → Center → ClassCohort → ClassScheduleRule → Session | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/{sessionId}/attendance` | feature endpoint | no static caller found → POST /api/academic/sessions/{sessionId}/attendance → app/api/academic/sessions/[sessionId]/attendance/route.ts:28 → AttendanceRecord → AuditEvent → CatchUpPackage → Session | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/sessions/{sessionId}` | feature endpoint | no static caller found → PUT /api/academic/sessions/{sessionId} → app/api/academic/sessions/[sessionId]/route.ts:135 → AuditEvent → Session | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes/{id}/members` | feature endpoint | app/admin/classes/[id]/edit/StudentManagement.tsx:32 → POST /api/academic/classes/{id}/members → app/api/academic/classes/[id]/members/route.ts:9 → ClassCohort → ClassMembership → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/homework` | feature endpoint | no static caller found → POST /api/academic/homework → app/api/academic/homework/route.ts:150 → AuditEvent → Course → Exercise → HomeworkAssignment → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/homework/batch` | feature endpoint | no static caller found → POST /api/academic/homework/batch → app/api/academic/homework/batch/route.ts:13 → AuditEvent → Course → Exercise → HomeworkAssignment → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/homework/{id}` | feature endpoint | no static caller found → GET /api/academic/homework/{id} → app/api/academic/homework/[id]/route.ts:7 → HomeworkAssignment → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/sessions/{sessionId}/mode` | feature endpoint | no static caller found → PATCH /api/academic/sessions/{sessionId}/mode → app/api/academic/sessions/[sessionId]/mode/route.ts:27 → AuditEvent → Session | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/classes/{id}/schedule` | feature endpoint | no static caller found → GET /api/academic/classes/{id}/schedule → app/api/academic/classes/[id]/schedule/route.ts:18 → ClassCohort → ClassScheduleRule | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/centre-settings` | feature endpoint | no static caller found → GET /api/academic/centre-settings → app/api/academic/centre-settings/route.ts:27 → Center | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/plan-items/{id}` | feature endpoint | components/tutoring/PlanEditor.tsx:44 → PATCH /api/academic/plan-items/{id} → app/api/academic/plan-items/[id]/route.ts:24 → ActivityLog → AuditEvent → SessionPlanItem → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/help-requests/{id}` | feature endpoint | no static caller found → PATCH /api/academic/help-requests/{id} → app/api/academic/help-requests/[id]/route.ts:106 → HelpRequest | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/attendance/bulk` | feature endpoint | app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx:96 → POST /api/academic/attendance/bulk → app/api/academic/attendance/bulk/route.ts:25 → AttendanceRecord → AuditEvent → CatchUpPackage → Session | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/help-requests` | feature endpoint | no static caller found → GET /api/academic/help-requests → app/api/academic/help-requests/route.ts:15 → HelpRequest → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/sessions/{sessionId}/students/{studentId}` | feature endpoint | no static caller found → PATCH /api/academic/sessions/{sessionId}/students/{studentId} → app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts:10 → AuditEvent → Course → Lesson → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
