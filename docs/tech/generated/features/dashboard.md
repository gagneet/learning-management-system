<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: dashboard

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("dashboard"))
    m2["Pages"]
      m3["/dashboard/student/awards"]
      m4["/dashboard/tutor/attendance/#123;sessionId#125;"]
      m5["/dashboard/supervisor/assessment-risk"]
      m6["/dashboard/supervisor/class-assessment"]
      m7["/dashboard/student"]
      m8["/dashboard/student/sessions"]
      m9["/dashboard/supervisor/financial"]
      m10["/dashboard/tutor/students/#123;studentId#125;/assessment/report"]
      m11["/dashboard/tutor/sessions"]
      m12["/dashboard/tutor/marking"]
      m13["/dashboard/student/catchups"]
      m14["/dashboard/tutor/sessions/#123;id#125;/live"]
      m15["/dashboard/tutor/students/#123;studentId#125;/promote"]
      m16["/dashboard/student/achievements"]
      m17["/dashboard/tutor"]
      m18["/dashboard/tutor/resources/media"]
      m19["/dashboard/parent"]
      m20["/dashboard/tutor/history"]
      m21["/dashboard/supervisor/governance/audit"]
      m22["/dashboard/settings"]
      m23["/dashboard/tutor/lessons"]
      m24["/dashboard/student/assessment/#123;placementId#125;/lesson/#123;lessonId#125;"]
      m25["/dashboard/profile"]
      m26["/dashboard/tutor/assessment"]
      m27["/dashboard/student/assessment"]
      m1["… 40 more in the tables below"]
    m28["Code: service"]
      m29["components/tickets/TicketDetailPage.tsx"]
      m30["components/tickets/TicketListPage.tsx"]
      m31["lib/academic/curriculum.ts"]
      m32["lib/academic/route-helpers.ts"]
      m33["lib/academic/tutor-actions.ts"]
    m34["Code: model"]
      m35["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m36["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m37["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m38["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m39["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m40["prisma/schema.prisma"]
    m42["Code: frontend"]
      m43["app/dashboard/page.tsx"]
      m44["app/dashboard/parent/assessment/page.tsx"]
      m45["app/dashboard/parent/page.tsx"]
      m46["app/dashboard/parent/payments/page.tsx"]
      m47["app/dashboard/parent/tickets/#91;id#93;/page.tsx"]
      m48["app/dashboard/parent/tickets/page.tsx"]
      m49["app/dashboard/profile/page.tsx"]
      m50["app/dashboard/settings/page.tsx"]
      m51["app/dashboard/student/achievements/page.tsx"]
      m52["app/dashboard/student/assessment/#91;placementId#93;/lesson/#91;lessonId#93;/page.tsx"]
      m53["app/dashboard/student/assessment/page.tsx"]
      m54["app/dashboard/student/awards/page.tsx"]
      m55["app/dashboard/student/catchups/#91;id#93;/page.tsx"]
      m56["app/dashboard/student/catchups/page.tsx"]
      m57["app/dashboard/student/chat/page.tsx"]
      m58["app/dashboard/student/exercises/#91;id#93;/page.tsx"]
      m59["app/dashboard/student/gamification/page.tsx"]
      m60["app/dashboard/student/goals/page.tsx"]
      m61["app/dashboard/student/help/page.tsx"]
      m62["app/dashboard/student/homework/page.tsx"]
      m63["app/dashboard/student/page.tsx"]
      m64["app/dashboard/student/sessions/page.tsx"]
      m65["app/dashboard/supervisor/assessment-analytics/page.tsx"]
      m66["app/dashboard/supervisor/assessment-kpis/page.tsx"]
      m67["app/dashboard/supervisor/assessment-risk/page.tsx"]
      m41["… 40 more in the tables below"]
    m69["Stores"]
      m70["GamificationProfile (PostgreSQL table)"]
      m71["Award (PostgreSQL table)"]
      m72["AwardRedemption (PostgreSQL table)"]
      m73["Session (PostgreSQL table)"]
      m74["StudentAgeAssessment (PostgreSQL table)"]
      m75["AgeLessonCompletion (PostgreSQL table)"]
      m76["ClassCohort (PostgreSQL table)"]
      m77["AcademicProfile (PostgreSQL table)"]
      m78["Enrollment (PostgreSQL table)"]
      m79["Lesson (PostgreSQL table)"]
      m80["Invoice (PostgreSQL table)"]
      m81["Payment (PostgreSQL table)"]
      m82["FinancialTransaction (PostgreSQL table)"]
      m83["User (PostgreSQL table)"]
      m84["HomeworkAssignment (PostgreSQL table)"]
      m85["CatchUpPackage (PostgreSQL table)"]
      m86["HelpRequest (PostgreSQL table)"]
      m87["StudentGoal (PostgreSQL table)"]
      m88["SubjectAssessment (PostgreSQL table)"]
      m89["ExerciseAttempt (PostgreSQL table)"]
      m90["TutorNote (PostgreSQL table)"]
      m91["AgePromotionTest (PostgreSQL table)"]
      m92["BadgeAward (PostgreSQL table)"]
      m93["LeaderboardOptIn (PostgreSQL table)"]
      m94["Course (PostgreSQL table)"]
      m68["… 21 more in the tables below"]
```

## Endpoints

None found.

## Pages

| Route | File |
|---|---|
| `/dashboard/student/awards` | app/dashboard/student/awards/page.tsx |
| `/dashboard/tutor/attendance/{sessionId}` | app/dashboard/tutor/attendance/[sessionId]/page.tsx |
| `/dashboard/supervisor/assessment-risk` | app/dashboard/supervisor/assessment-risk/page.tsx |
| `/dashboard/supervisor/class-assessment` | app/dashboard/supervisor/class-assessment/page.tsx |
| `/dashboard/student` | app/dashboard/student/page.tsx |
| `/dashboard/student/sessions` | app/dashboard/student/sessions/page.tsx |
| `/dashboard/supervisor/financial` | app/dashboard/supervisor/financial/page.tsx |
| `/dashboard/tutor/students/{studentId}/assessment/report` | app/dashboard/tutor/students/[studentId]/assessment/report/page.tsx |
| `/dashboard/tutor/sessions` | app/dashboard/tutor/sessions/page.tsx |
| `/dashboard/tutor/marking` | app/dashboard/tutor/marking/page.tsx |
| `/dashboard/student/catchups` | app/dashboard/student/catchups/page.tsx |
| `/dashboard/tutor/sessions/{id}/live` | app/dashboard/tutor/sessions/[id]/live/page.tsx |
| `/dashboard/tutor/students/{studentId}/promote` | app/dashboard/tutor/students/[studentId]/promote/page.tsx |
| `/dashboard/student/achievements` | app/dashboard/student/achievements/page.tsx |
| `/dashboard/tutor` | app/dashboard/tutor/page.tsx |
| `/dashboard/tutor/resources/media` | app/dashboard/tutor/resources/media/page.tsx |
| `/dashboard/parent` | app/dashboard/parent/page.tsx |
| `/dashboard/tutor/history` | app/dashboard/tutor/history/page.tsx |
| `/dashboard/supervisor/governance/audit` | app/dashboard/supervisor/governance/audit/page.tsx |
| `/dashboard/settings` | app/dashboard/settings/page.tsx |
| `/dashboard/tutor/lessons` | app/dashboard/tutor/lessons/page.tsx |
| `/dashboard/student/assessment/{placementId}/lesson/{lessonId}` | app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/page.tsx |
| `/dashboard/profile` | app/dashboard/profile/page.tsx |
| `/dashboard/tutor/assessment` | app/dashboard/tutor/assessment/page.tsx |
| `/dashboard/student/assessment` | app/dashboard/student/assessment/page.tsx |
| `/dashboard/student/gamification` | app/dashboard/student/gamification/page.tsx |
| `/dashboard/tutor/assessments/create` | app/dashboard/tutor/assessments/create/page.tsx |
| `/dashboard/tutor/my-day` | app/dashboard/tutor/my-day/page.tsx |
| `/dashboard/tutor/resources/templates` | app/dashboard/tutor/resources/templates/page.tsx |
| `/dashboard/tutor/resources/assessments` | app/dashboard/tutor/resources/assessments/page.tsx |
| `/dashboard/tutor/tickets/{id}` | app/dashboard/tutor/tickets/[id]/page.tsx |
| `/dashboard/supervisor/transactions` | app/dashboard/supervisor/transactions/page.tsx |
| `/dashboard/supervisor/assessment-kpis` | app/dashboard/supervisor/assessment-kpis/page.tsx |
| `/dashboard/tutor/students` | app/dashboard/tutor/students/page.tsx |
| `/dashboard/student/help` | app/dashboard/student/help/page.tsx |
| `/dashboard/tutor/catchups/{id}` | app/dashboard/tutor/catchups/[id]/page.tsx |
| `/dashboard/tutor/content-library` | app/dashboard/tutor/content-library/page.tsx |
| `/dashboard/supervisor/fees` | app/dashboard/supervisor/fees/page.tsx |
| `/dashboard/tutor/students/{studentId}` | app/dashboard/tutor/students/[studentId]/page.tsx |
| `/dashboard/student/chat` | app/dashboard/student/chat/page.tsx |
| `/dashboard/tutor/courses` | app/dashboard/tutor/courses/page.tsx |
| `/dashboard/supervisor/governance/approvals` | app/dashboard/supervisor/governance/approvals/page.tsx |
| `/dashboard/supervisor/tickets` | app/dashboard/supervisor/tickets/page.tsx |
| `/dashboard/tutor/resources` | app/dashboard/tutor/resources/page.tsx |
| `/dashboard/tutor/planner` | app/dashboard/tutor/planner/page.tsx |
| `/dashboard/supervisor` | app/dashboard/supervisor/page.tsx |
| `/dashboard/tutor/catchups` | app/dashboard/tutor/catchups/page.tsx |
| `/dashboard/parent/assessment` | app/dashboard/parent/assessment/page.tsx |
| `/dashboard` | app/dashboard/page.tsx |
| `/dashboard/parent/payments` | app/dashboard/parent/payments/page.tsx |
| `/dashboard/student/goals` | app/dashboard/student/goals/page.tsx |
| `/dashboard/supervisor/class-assessment/{classId}` | app/dashboard/supervisor/class-assessment/[classId]/page.tsx |
| `/dashboard/tutor/students/{studentId}/assessment` | app/dashboard/tutor/students/[studentId]/assessment/page.tsx |
| `/dashboard/parent/tickets` | app/dashboard/parent/tickets/page.tsx |
| `/dashboard/tutor/homework/{id}` | app/dashboard/tutor/homework/[id]/page.tsx |
| `/dashboard/supervisor/tickets/{id}` | app/dashboard/supervisor/tickets/[id]/page.tsx |
| `/dashboard/parent/tickets/{id}` | app/dashboard/parent/tickets/[id]/page.tsx |
| `/dashboard/student/catchups/{id}` | app/dashboard/student/catchups/[id]/page.tsx |
| `/dashboard/student/exercises/{id}` | app/dashboard/student/exercises/[id]/page.tsx |
| `/dashboard/tutor/tickets` | app/dashboard/tutor/tickets/page.tsx |
| `/dashboard/supervisor/fees/invoices/{id}` | app/dashboard/supervisor/fees/invoices/[id]/page.tsx |
| `/dashboard/supervisor/assessment-analytics` | app/dashboard/supervisor/assessment-analytics/page.tsx |
| `/dashboard/student/homework` | app/dashboard/student/homework/page.tsx |
| `/dashboard/tutor/sessions/{id}/video` | app/dashboard/tutor/sessions/[id]/video/page.tsx |
| `/dashboard/tutor/sessions/{id}` | app/dashboard/tutor/sessions/[id]/page.tsx |

## Files by layer

| File | Layer |
|---|---|
| app/dashboard/page.tsx | frontend |
| app/dashboard/parent/assessment/page.tsx | frontend |
| app/dashboard/parent/page.tsx | frontend |
| app/dashboard/parent/payments/page.tsx | frontend |
| app/dashboard/parent/tickets/[id]/page.tsx | frontend |
| app/dashboard/parent/tickets/page.tsx | frontend |
| app/dashboard/profile/page.tsx | frontend |
| app/dashboard/settings/page.tsx | frontend |
| app/dashboard/student/achievements/page.tsx | frontend |
| app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/page.tsx | frontend |
| app/dashboard/student/assessment/page.tsx | frontend |
| app/dashboard/student/awards/page.tsx | frontend |
| app/dashboard/student/catchups/[id]/page.tsx | frontend |
| app/dashboard/student/catchups/page.tsx | frontend |
| app/dashboard/student/chat/page.tsx | frontend |
| app/dashboard/student/exercises/[id]/page.tsx | frontend |
| app/dashboard/student/gamification/page.tsx | frontend |
| app/dashboard/student/goals/page.tsx | frontend |
| app/dashboard/student/help/page.tsx | frontend |
| app/dashboard/student/homework/page.tsx | frontend |
| app/dashboard/student/page.tsx | frontend |
| app/dashboard/student/sessions/page.tsx | frontend |
| app/dashboard/supervisor/assessment-analytics/page.tsx | frontend |
| app/dashboard/supervisor/assessment-kpis/page.tsx | frontend |
| app/dashboard/supervisor/assessment-risk/page.tsx | frontend |
| app/dashboard/supervisor/class-assessment/[classId]/page.tsx | frontend |
| app/dashboard/supervisor/class-assessment/page.tsx | frontend |
| app/dashboard/supervisor/fees/invoices/[id]/page.tsx | frontend |
| app/dashboard/supervisor/fees/page.tsx | frontend |
| app/dashboard/supervisor/financial/page.tsx | frontend |
| app/dashboard/supervisor/governance/approvals/page.tsx | frontend |
| app/dashboard/supervisor/governance/audit/page.tsx | frontend |
| app/dashboard/supervisor/page.tsx | frontend |
| app/dashboard/supervisor/tickets/[id]/page.tsx | frontend |
| app/dashboard/supervisor/tickets/page.tsx | frontend |
| app/dashboard/supervisor/transactions/page.tsx | frontend |
| app/dashboard/tutor/assessment/page.tsx | frontend |
| app/dashboard/tutor/assessments/create/page.tsx | frontend |
| app/dashboard/tutor/attendance/[sessionId]/page.tsx | frontend |
| app/dashboard/tutor/catchups/[id]/page.tsx | frontend |
| app/dashboard/tutor/catchups/page.tsx | frontend |
| app/dashboard/tutor/content-library/page.tsx | frontend |
| app/dashboard/tutor/courses/page.tsx | frontend |
| app/dashboard/tutor/history/page.tsx | frontend |
| app/dashboard/tutor/homework/[id]/page.tsx | frontend |
| app/dashboard/tutor/lessons/page.tsx | frontend |
| app/dashboard/tutor/marking/page.tsx | frontend |
| app/dashboard/tutor/my-day/page.tsx | frontend |
| app/dashboard/tutor/page.tsx | frontend |
| app/dashboard/tutor/planner/page.tsx | frontend |
| app/dashboard/tutor/resources/assessments/page.tsx | frontend |
| app/dashboard/tutor/resources/media/page.tsx | frontend |
| app/dashboard/tutor/resources/page.tsx | frontend |
| app/dashboard/tutor/resources/templates/page.tsx | frontend |
| app/dashboard/tutor/sessions/[id]/live/page.tsx | frontend |
| app/dashboard/tutor/sessions/[id]/page.tsx | frontend |
| app/dashboard/tutor/sessions/[id]/video/page.tsx | frontend |
| app/dashboard/tutor/sessions/page.tsx | frontend |
| app/dashboard/tutor/students/[studentId]/assessment/page.tsx | frontend |
| app/dashboard/tutor/students/[studentId]/assessment/report/page.tsx | frontend |
| app/dashboard/tutor/students/[studentId]/page.tsx | frontend |
| app/dashboard/tutor/students/[studentId]/promote/page.tsx | frontend |
| app/dashboard/tutor/students/page.tsx | frontend |
| app/dashboard/tutor/tickets/[id]/page.tsx | frontend |
| app/dashboard/tutor/tickets/page.tsx | frontend |
| components/tickets/TicketDetailPage.tsx | service |
| components/tickets/TicketListPage.tsx | service |
| lib/academic/curriculum.ts | service |
| lib/academic/route-helpers.ts | service |
| lib/academic/tutor-actions.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/schema.prisma | model |

## Calls to other groups

- `POST /api/v1/awards/{dynamic}/redeem`
- `POST /api/academic/attendance/bulk`
- `POST /api/v1/student-placements/{dynamic}/lesson-completions`
- `PATCH /api/v1/help-requests/{dynamic}`
- `PUT /api/sessions/{dynamic}`
- `POST /api/v1/tutor-notes`
- `GET /api/v1/students/{dynamic}/next-content`
- `POST /api/v1/homework`
- `POST /api/v1/promotion-tests/{dynamic}/attempts`
- `GET /api/users/me`
- `PATCH /api/users/me`
- `POST /api/lesson-builder`
- `POST /api/v1/student-placements/bulk`
- `POST /api/v1/assessments`
- `GET /api/academic/tutor/my-day`
- `GET /api/v1/lesson-marking-queue`
- `GET /api/v1/assessment-export`
- `POST /api/v1/help-requests`
- `PATCH /api/catchups/{dynamic}`
- `POST /api/v1/student-traits`
- `POST /api/governance/approvals/{dynamic}/approve`
- `POST /api/governance/approvals/{dynamic}/reject`
- `POST /api/tickets`
- `POST /api/academic/sessions/manage`
- `POST /api/v1/student-goals`
- `PATCH /api/v1/homework/{dynamic}`
- `POST /api/v1/exercises/{dynamic}/submit`
- `POST /api/v1/exercises/{dynamic}/start`
- `PATCH /api/academic/plan-items/{dynamic}`

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query dashboard`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `POST /api/v1/awards/{id}/redeem` | outbound request | no static caller found → POST /api/v1/awards/{id}/redeem → app/api/v1/awards/[id]/redeem/route.ts:16 → Award → AwardRedemption → GamificationProfile → User → XPTransaction | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/attendance/bulk` | outbound request | no static caller found → POST /api/academic/attendance/bulk → app/api/academic/attendance/bulk/route.ts:25 → AttendanceRecord → AuditEvent → CatchUpPackage → Session | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-placements/{id}/lesson-completions` | outbound request | no static caller found → POST /api/v1/student-placements/{id}/lesson-completions → app/api/v1/student-placements/[id]/lesson-completions/route.ts:117 → AgeAssessmentLesson → AgeLessonCompletion → AgePromotionTest → Notification → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/help-requests/{param1}` | outbound request | no static caller found → PATCH /api/v1/help-requests/{param1} → no handler found | route registration and HTTP method | unresolved |
| `PUT /api/sessions/{id}` | outbound request | no static caller found → PUT /api/sessions/{id} → app/api/sessions/[id]/route.ts:17 → AuditEvent → Session | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/tutor-notes` | outbound request | no static caller found → POST /api/v1/tutor-notes → app/api/v1/tutor-notes/route.ts:139 → ActivityLog → StudentSessionEnrollment → TutorNote → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/students/{id}/next-content` | outbound request | no static caller found → GET /api/v1/students/{id}/next-content → app/api/v1/students/[id]/next-content/route.ts:6 → ContentUnit → ExerciseAttempt → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/homework` | outbound request | no static caller found → POST /api/v1/homework → no handler found | route registration and HTTP method | unresolved |
| `POST /api/v1/promotion-tests/{id}/attempts` | outbound request | no static caller found → POST /api/v1/promotion-tests/{id}/attempts → app/api/v1/promotion-tests/[id]/attempts/route.ts:238 → AgeAssessmentHistory → AgeAssessmentLesson → AgePromotionAttempt → AgePromotionTest → AssessmentAge → GamificationProfile → Notification → StudentAgeAssessment → XPTransaction | the client and handler locations, then each store boundary | exact |
| `GET /api/users/me` | outbound request | app/dashboard/settings/page.tsx:26 → GET /api/users/me → app/api/users/me/route.ts:5 → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/users/me` | outbound request | app/dashboard/settings/page.tsx:52 → PATCH /api/users/me → app/api/users/me/route.ts:40 → User | the client and handler locations, then each store boundary | exact |
| `POST /api/lesson-builder` | outbound request | no static caller found → POST /api/lesson-builder → app/api/lesson-builder/route.ts:24 → Course → Lesson → LessonPlan → Module | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-placements/bulk` | outbound request | no static caller found → POST /api/v1/student-placements/bulk → app/api/v1/student-placements/bulk/route.ts:23 → AgeAssessmentHistory → AssessmentAge → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/assessments` | outbound request | no static caller found → POST /api/v1/assessments → app/api/v1/assessments/route.ts:6 → AcademicProfileLog → Course → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/tutor/my-day` | outbound request | no static caller found → GET /api/academic/tutor/my-day → app/api/academic/tutor/my-day/route.ts:11 → Center → Enrollment → ExerciseAttempt → HelpRequest → HomeworkAssignment → Session | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/lesson-marking-queue` | outbound request | no static caller found → GET /api/v1/lesson-marking-queue → app/api/v1/lesson-marking-queue/route.ts:5 → AgeLessonCompletion | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/assessment-export` | outbound request | no static caller found → GET /api/v1/assessment-export → app/api/v1/assessment-export/route.ts:8 → StudentAgeAssessment | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/help-requests` | outbound request | no static caller found → POST /api/v1/help-requests → no handler found | route registration and HTTP method | unresolved |
| `PATCH /api/catchups/{id}` | outbound request | no static caller found → PATCH /api/catchups/{id} → app/api/catchups/[id]/route.ts:16 → AuditEvent → CatchUpPackage | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-traits` | outbound request | no static caller found → POST /api/v1/student-traits → app/api/v1/student-traits/route.ts:6 → Course → StudentStrengthWeakness → User | the client and handler locations, then each store boundary | exact |
| `POST /api/governance/approvals/{id}/approve` | outbound request | no static caller found → POST /api/governance/approvals/{id}/approve → app/api/governance/approvals/[id]/approve/route.ts:24 → ApprovalRequest → AuditEvent → Invoice → Refund → StudentAccount | the client and handler locations, then each store boundary | exact |
| `POST /api/governance/approvals/{id}/reject` | outbound request | no static caller found → POST /api/governance/approvals/{id}/reject → app/api/governance/approvals/[id]/reject/route.ts:24 → ApprovalRequest → AuditEvent → Refund | the client and handler locations, then each store boundary | exact |
| `POST /api/tickets` | outbound request | no static caller found → POST /api/tickets → app/api/tickets/route.ts:117 → AuditEvent → SLAConfig → Ticket | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/manage` | outbound request | no static caller found → POST /api/academic/sessions/manage → app/api/academic/sessions/manage/route.ts:33 → AgeAssessmentLesson → AuditEvent → Center → ClassCohort → Session → SessionPlanItem → StudentAgeAssessment → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-goals` | outbound request | no static caller found → POST /api/v1/student-goals → app/api/v1/student-goals/route.ts:91 → StudentGoal → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/homework/{param1}` | outbound request | no static caller found → PATCH /api/v1/homework/{param1} → no handler found | route registration and HTTP method | unresolved |
| `POST /api/v1/exercises/{id}/submit` | outbound request | no static caller found → POST /api/v1/exercises/{id}/submit → app/api/v1/exercises/[id]/submit/route.ts:15 → ActivityLog → ExerciseAttempt → GamificationProfile → HomeworkAssignment → HomeworkExercise → SessionPlanItem → StudentSessionEnrollment → XPTransaction | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/exercises/{id}/start` | outbound request | no static caller found → POST /api/v1/exercises/{id}/start → app/api/v1/exercises/[id]/start/route.ts:13 → ActivityLog → Exercise → ExerciseAttempt → HomeworkAssignment → SessionPlanItem → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/plan-items/{id}` | outbound request | no static caller found → PATCH /api/academic/plan-items/{id} → app/api/academic/plan-items/[id]/route.ts:24 → ActivityLog → AuditEvent → SessionPlanItem → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
