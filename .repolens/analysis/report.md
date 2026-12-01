# Repository Lens analysis

Repository: tutoring-core. Supported analysis complete: False.

- Incomplete: SQL_PARSE_ERROR x2 (e.g. prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql:23, prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql:29)

Produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter; configuration 26a738faa98a.

3946 nodes, 10209 relationships, 142 analysis diagnostics, 1 findings.

## Linkage map

```mermaid
flowchart TD
    n_postgres_table_77508c97b4c33b[("postgres_table: AgeAssessmentLesson")]
    n_postgres_table_64f716164b7071[("postgres_table: AgePromotionTest")]
    n_postgres_table_6b8a62af43d581[("postgres_table: ApprovalRequest")]
    n_postgres_table_50e3aceebd8db4[("postgres_table: AssessmentAge")]
    n_postgres_table_4d093ec9256b81[("postgres_table: AttendanceRecord")]
    n_postgres_table_767553fb515452[("postgres_table: Award")]
    n_postgres_table_a0c72fa219f786[("postgres_table: AwardRedemption")]
    n_postgres_table_0618d8a1fcfd60[("postgres_table: CatchUpPackage")]
    n_postgres_table_a96ed217628ab2[("postgres_table: Center")]
    n_postgres_table_6961c78223ce21[("postgres_table: ClassCohort")]
    n_postgres_table_cac29c9c75919d[("postgres_table: Course")]
    n_postgres_table_e2c182a82f84b8[("postgres_table: Enrollment")]
    n_postgres_table_4d6cf3b4419b2a[("postgres_table: Exercise")]
    n_postgres_table_b04490c41bc4c7[("postgres_table: ExerciseAttempt")]
    n_postgres_table_f2130cd75c389a[("postgres_table: FeePlan")]
    n_postgres_table_447c0e37ef54b6[("postgres_table: GamificationProfile")]
    n_postgres_table_527207acbc46ab[("postgres_table: HelpRequest")]
    n_postgres_table_623a1edf1f0eac[("postgres_table: HomeworkAssignment")]
    n_postgres_table_e34b9976bac913[("postgres_table: Invoice")]
    n_postgres_table_42f13cec6e26a8[("postgres_table: Lesson")]
    n_postgres_table_0b90a0650ad599[("postgres_table: Payment")]
    n_postgres_table_45e5dcdb824012[("postgres_table: Refund")]
    n_postgres_table_8f33570a3c1c51[("postgres_table: Session")]
    n_postgres_table_de74164594ee25[("postgres_table: StudentAgeAssessment")]
    n_postgres_table_be97ea3fff2291[("postgres_table: StudentSessionEnrollment")]
    n_postgres_table_b5de8682223a2d[("postgres_table: SubjectAssessment")]
    n_postgres_table_02f60646d9cdb2[("postgres_table: Ticket")]
    n_postgres_table_c48e18ce2f9a86[("postgres_table: TutorNote")]
    n_postgres_table_a422a2cfaae6ef[("postgres_table: User")]
    n_postgres_table_7fef0865d8abf7[("postgres_table: pg_constraint")]
    n_postgres_table_02f60646d9cdb2 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_02f60646d9cdb2 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_02f60646d9cdb2 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_0618d8a1fcfd60 -->|REFERENCES · exact| n_postgres_table_4d093ec9256b81
    n_postgres_table_0618d8a1fcfd60 -->|REFERENCES · exact| n_postgres_table_8f33570a3c1c51
    n_postgres_table_0618d8a1fcfd60 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_0b90a0650ad599 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_0b90a0650ad599 -->|REFERENCES · exact| n_postgres_table_e34b9976bac913
    n_postgres_table_447c0e37ef54b6 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_45e5dcdb824012 -->|REFERENCES · exact| n_postgres_table_0b90a0650ad599
    n_postgres_table_45e5dcdb824012 -->|REFERENCES · exact| n_postgres_table_6b8a62af43d581
    n_postgres_table_45e5dcdb824012 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_45e5dcdb824012 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_4d093ec9256b81 -->|REFERENCES · exact| n_postgres_table_8f33570a3c1c51
    n_postgres_table_4d093ec9256b81 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_4d093ec9256b81 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_4d6cf3b4419b2a -->|REFERENCES · exact| n_postgres_table_42f13cec6e26a8
    n_postgres_table_527207acbc46ab -->|REFERENCES · exact| n_postgres_table_4d6cf3b4419b2a
    n_postgres_table_527207acbc46ab -->|REFERENCES · exact| n_postgres_table_8f33570a3c1c51
    n_postgres_table_527207acbc46ab -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_527207acbc46ab -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_527207acbc46ab -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_527207acbc46ab -->|REFERENCES · exact| n_postgres_table_be97ea3fff2291
    n_postgres_table_623a1edf1f0eac -->|REFERENCES · exact| n_postgres_table_4d6cf3b4419b2a
    n_postgres_table_623a1edf1f0eac -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_623a1edf1f0eac -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_623a1edf1f0eac -->|REFERENCES · exact| n_postgres_table_be97ea3fff2291
    n_postgres_table_623a1edf1f0eac -->|REFERENCES · exact| n_postgres_table_cac29c9c75919d
    n_postgres_table_64f716164b7071 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_6961c78223ce21 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_6961c78223ce21 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_6b8a62af43d581 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_6b8a62af43d581 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_6b8a62af43d581 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_767553fb515452 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_77508c97b4c33b -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_8f33570a3c1c51 -->|REFERENCES · exact| n_postgres_table_6961c78223ce21
    n_postgres_table_8f33570a3c1c51 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_8f33570a3c1c51 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_a0c72fa219f786 -->|REFERENCES · exact| n_postgres_table_767553fb515452
    n_postgres_table_a0c72fa219f786 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_a422a2cfaae6ef -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_a422a2cfaae6ef -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_b04490c41bc4c7 -->|REFERENCES · exact| n_postgres_table_4d6cf3b4419b2a
    n_postgres_table_b04490c41bc4c7 -->|REFERENCES · exact| n_postgres_table_623a1edf1f0eac
    n_postgres_table_b04490c41bc4c7 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_b04490c41bc4c7 -->|REFERENCES · exact| n_postgres_table_be97ea3fff2291
    n_postgres_table_b5de8682223a2d -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_b5de8682223a2d -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_b5de8682223a2d -->|REFERENCES · exact| n_postgres_table_cac29c9c75919d
    n_postgres_table_be97ea3fff2291 -->|REFERENCES · exact| n_postgres_table_42f13cec6e26a8
    n_postgres_table_be97ea3fff2291 -->|REFERENCES · exact| n_postgres_table_8f33570a3c1c51
    n_postgres_table_be97ea3fff2291 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_be97ea3fff2291 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_be97ea3fff2291 -->|REFERENCES · exact| n_postgres_table_cac29c9c75919d
    n_postgres_table_c48e18ce2f9a86 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_c48e18ce2f9a86 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_c48e18ce2f9a86 -->|REFERENCES · exact| n_postgres_table_be97ea3fff2291
    n_postgres_table_c48e18ce2f9a86 -->|REFERENCES · exact| n_postgres_table_cac29c9c75919d
    n_postgres_table_cac29c9c75919d -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_cac29c9c75919d -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_e2c182a82f84b8 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_e2c182a82f84b8 -->|REFERENCES · exact| n_postgres_table_cac29c9c75919d
    n_postgres_table_e34b9976bac913 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_e34b9976bac913 -->|REFERENCES · exact| n_postgres_table_f2130cd75c389a
    n_postgres_table_f2130cd75c389a -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
```

Diagram omits 3916 nodes. Use --query to inspect one feature or module.

## Findings

| Priority | Rule | Location | Finding |
|---|---|---|---|
| P2 | stack/api-method-mismatch | app/dashboard/tutor/planner/SessionPlannerClient.tsx:62 | POST /api/sessions/create has no handler, but the route is handled for GET, PUT, so the call gets 405 Method Not Allowed. Called from app/dashboard/tutor/planner/SessionPlannerClient.tsx:62. |

## Analysis diagnostics

| Level | Code | Evidence | Action |
|---|---|---|---|
| info | DYNAMIC_HTTP_REQUEST | components/finance/FinanceForms.tsx:28 | Declare the API mapping or review the request wrapper. |
| info | DYNAMIC_HTTP_REQUEST | components/tickets/TicketDetailControls.tsx:24 | Declare the API mapping or review the request wrapper. |
| warning | SQL_PARSE_ERROR | prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql:23 | Check the SQL dialect, interpolation and parser support. |
| warning | SQL_PARSE_ERROR | prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql:29 | Check the SQL dialect, interpolation and parser support. |
| info | AMBIGUOUS_CALL | lib/gamification-utils.ts:46 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/gamification-utils.ts:70 | Treat this edge as a candidate until imports or type information resolve it. |
| info | DYNAMIC_HTTP_REQUEST | lib/video-service.ts:333 | Spell more of the path at the call site, or declare the API mapping. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/catchups/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/catchups/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/centre-settings/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/classes/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/classes/[id]/schedule/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/help-requests/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/help-requests/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/help-requests/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/help-requests/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/homework/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/homework/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/homework/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/homework/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/homework/batch/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/[sessionId]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/[sessionId]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/[sessionId]/attendance/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/[sessionId]/mode/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/[sessionId]/students/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/[sessionId]/students/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/by-date/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/create/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/manage/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/presence/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic-profile/[userId]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic-profile/[userId]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/admin/login-logs/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/admin/transfer-user/export/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/admin/transfer-user/import/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/attendance/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/attendance/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/catchups/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/classes/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/classes/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/classes/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/classes/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/classes/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/cohorts/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/cohorts/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/cohorts/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/cohorts/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/cohorts/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/courses/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/courses/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/finance/fee-plans/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/finance/fee-plans/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/finance/fee-plans/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/finance/fee-plans/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/finance/fee-plans/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/finance/invoices/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/finance/invoices/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/finance/invoices/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/finance/payments/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/finance/refunds/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/finance/refunds/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/finance/refunds/[id]/approve/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/financial/reports/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/financial/transactions/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/financial/transactions/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/gamification/[userId]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/gamification/award-badge/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/gamification/award-xp/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/governance/approvals/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/governance/audit/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/health/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/notifications/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/notifications/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/attendance/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/mode/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/students/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/students/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/students/[studentId]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/students/[studentId]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/video/create/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/video/create/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/video/recording/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/video/recording/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/video/recording/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/video/token/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/[id]/comments/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/[id]/comments/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/[id]/escalate/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/users/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/users/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/assessment-grid/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/assessment-levels/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/assessment-levels/[id]/lessons/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/assessment-levels/[id]/lessons/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/assessments/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/award-redemptions/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/award-redemptions/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/award-redemptions/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/awards/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/awards/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/awards/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/awards/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/awards/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/exercises/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/lessons/[lessonId]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/promotion-tests/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/promotion-tests/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/promotion-tests/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/promotion-tests/[id]/attempts/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/student-goals/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/student-goals/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/student-goals/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/student-goals/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/student-placements/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/student-placements/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/student-placements/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/student-placements/[id]/lesson-completions/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/student-traits/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/students/[id]/assessments/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/students/[id]/assessments/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/students/[id]/assessments/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/tickets/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/tutor-notes/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/tutor-notes/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/tutor-notes/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/tutor-notes/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| warning | API_CALL_WITHOUT_HANDLER | POST /api/v1/help-requests | Check API prefixes, dynamic path normalization, proxy routes, or a missing backend handler. |
| warning | API_CALL_WITHOUT_HANDLER | POST /api/v1/homework | Check API prefixes, dynamic path normalization, proxy routes, or a missing backend handler. |
| warning | API_CALL_WITHOUT_HANDLER | PATCH /api/v1/homework/{dynamic} | Check API prefixes, dynamic path normalization, proxy routes, or a missing backend handler. |
| warning | API_METHOD_MISMATCH | POST /api/sessions/create | Use a method the route serves, or add a handler for this method. |
| warning | API_CALL_WITHOUT_HANDLER | POST /api/v1/homework/batch | Check API prefixes, dynamic path normalization, proxy routes, or a missing backend handler. |
| warning | API_CALL_WITHOUT_HANDLER | PATCH /api/v1/help-requests/{dynamic} | Check API prefixes, dynamic path normalization, proxy routes, or a missing backend handler. |
| warning | API_CALL_WITHOUT_HANDLER | DELETE /rooms/{dynamic} | Check API prefixes, dynamic path normalization, proxy routes, or a missing backend handler. |
| warning | API_CALL_WITHOUT_HANDLER | DELETE /recordings/{dynamic} | Check API prefixes, dynamic path normalization, proxy routes, or a missing backend handler. |

## Coverage and limits

- Static syntax and declared relationships do not prove runtime calls, authorization or business behavior.
- JavaScript/TypeScript call targets have no compiler type resolution; dynamic imports, package `exports` maps and runtime-assigned members may remain unresolved.
- Next.js App Router and Pages Router routes and pages are modelled; middleware, rewrites, redirects and server-action authorization are not. Other JS/TS backends are modelled only as `app.<verb>("/literal", handler)` on an Express/Fastify/Hono/Polka/Elysia server the same file creates and starts listening (probable). Routers and plugins under a mount prefix, NestJS controllers, SvelteKit `+server`, Astro and Expo API routes, Remix/React Router `loader`/`action`, Nuxt server handlers and Python frameworks other than FastAPI (Flask, Django, ...) are not modelled: when code outside test paths registers such routes (a Python module must also build the app), `API_CALL_WITHOUT_HANDLER` and `API_METHOD_MISMATCH` are info and name them. That judgement is repository-wide, not per package. `.route(path).<verb>()` chains, hapi/Fastify `.route({ method, path, handler })` objects and a router-named parameter given a handler by reference count as such registrations.
- FastAPI includes, sub-app mounts, `api_route`/`add_api_route`, dependencies and prefixes from module constants or settings defaults are resolved; prefixes computed at runtime and routes registered in loops over non-literal values remain unresolved.
- PostgreSQL references are parsed from literal SQL, one statement at a time for .sql files; DDL the parser keeps as text (RLS, policies and their USING/WITH CHECK tables, triggers, grants, routines) is read lexically, and PL/pgSQL bodies only where a statement parses alone; `SQL_UNSUPPORTED_STATEMENT` lists only the known kinds whose effect is not modelled (rules, event triggers, maintenance commands, DO blocks that EXECUTE a string). No database connection, live schema, RLS enforcement or query-plan validation is performed.
- `SQL_UNKNOWN_COLUMN` checks only references attributable to one physical table, outside migrations and test paths, against the project's Prisma schema or scanned `CREATE`/`ALTER TABLE` DDL; dynamic SQL, CTEs, views, tables other ORMs or unparsed-language migrations manage, and unqualified names under a changed `search_path` are not checked.
- A `.sql` file detected as another dialect (T-SQL, MySQL, Oracle, SQLite) or a dbt/Jinja template is reported once as `SQL_DIALECT_NOT_POSTGRES` and not read, so its tables are not recorded.
- A JS/TS request URL or client base that starts with a configured origin (`process.env.X`, `import.meta.env.X`, an origin-named constant) is this repository's API only when the origin's name, after a framework prefix such as `NEXT_PUBLIC_` or `VITE_`, is made of words like API, BACKEND, SERVER, BASE or URL, or is listed in `[impact] api_origins`; another name (`STRIPE_API_URL`) is an `EXTERNAL_API_REFERENCE`, and a `localhost`/`127.0.0.1` origin is this repository. A call matched only after skipping the path an origin may carry is `ambiguous` and needs a literal segment. A URL of only runtime segments, or an open-ended one more than `max_ambiguous_targets` handlers could serve, is `DYNAMIC_HTTP_REQUEST`: neither linked nor a gap. A client whose declaration cannot be traced gets `[impact] client_api_base`, else the one base URL its package declares, else the repository's one, never added twice; jQuery, Angular `HttpClient`, bare axios/ky, browser-test globals and receivers in test code get no assumed base.
- Store references matched only by a pattern in test code or fixtures link only to stores other evidence found, and a router/datastore artifact's `postgres_unverified_refs` link only to tables the scan found by more than a pattern; the other names are counted in `ARTIFACT_STORE_UNCONFIRMED` (info).
- A JS/TS MongoDB collection is recorded only when the receiver is provably a driver handle in that file or through one local import; handles passed as untyped parameters, returned from functions, split across lines before `.collection()` or set in another file are missed.
- Built-in security/performance findings cover Python and Alembic. For JS/TS the only built-in security check is SQL text that splices in a CLI argument or request input, traced through variables within one file; other JS/TS security coverage requires imported SARIF from a separate analyzer. Request input is recognised only in these shapes: Express/Fastify/Next.js `req`/`request` `.query|body|params|headers|cookies|url|nextUrl`, Koa `ctx.query|params|body` and `ctx.request.query|body|params|headers|files`, hapi `request.payload|params|query`, Lambda `event.queryStringParameters|pathParameters`, `request.json()|formData()|text()`, `<any>.searchParams.get()`, h3/Nuxt `getQuery()|readBody()|getRouterParam()`, `location.search|hash`, `params`/`searchParams` of Next.js route handlers and default exports, `params`/`url` of functions named `load`, `loader`, `action` or an HTTP verb, and NestJS `@Body()`/`@Param()`/`@Query()`/`@Headers()`/`@Req()` parameters. Numeric conversions and arithmetic, node-postgres and pg-format quoting helpers, mysql/sqlstring `escape`/`escapeId` on a receiver named or imported like a SQL connection, placeholder lists built without reading the elements, lookups in a constant object or array, and `includes`/`has`/`in`/`hasOwnProperty`/`typeof`/`Number.isInteger` guards over a constant or inline literal table (also `Object.keys`/`Object.values` of one) are not tainted: in a ternary, inside the guarding `if`, or after an `if (!guard)` in an enclosing block that throws, returns, breaks or continues, with no later assignment. Guards in helper functions or `else` branches are not followed. Escaped string text (`\'`, `\u0065`) is decoded before SQL and URLs are rebuilt.
- Dead-code judgements for JS/TS callers follow imports (including `const { a } = require()`, literal dynamic `import()` and side-effect imports, which load the whole module) and same-file uses by value from routed pages, handlers and entry files: entry-named stems such as `main`, `index`, `page`, `route` and `layout` (a re-export-only `index` barrel is not one), Next.js special and metadata files, Remix `root`, `entry.client`/`entry.server` and `app/routes/**`, SvelteKit `+page`/`+layout`/`+server`, files a package.json names in `main`, `module`, `browser`, `bin` or `exports`, and every file under `app/` in a package that uses Expo Router. A repository containing any .vue, .svelte, .astro or .mdx file gets no dead-code judgements, because those files' imports are not read. Code loaded by configuration, HTML or runtime-built import paths can still be reported as unreachable.
- Untracked files that git ignores (`[impact] respect_gitignore`) and non-source files over `max_file_bytes` (`DATA_FILE_SKIPPED`) are not scanned and do not make the analysis incomplete; in a git submodule or nested checkout, ignore rules are read only from the checkout that holds the scanned root. The built-in Python checks apply the same setting, read like the graph's from `[impact]` and `.impact-tracer.json`; deployment manifests are read even when git ignores them, and under `repolens scan` or `repolens report` a git that cannot list ignored files leaves every file read without a diagnostic.
- Unresolved local imports, router mounts and mount cycles in test code (a tests/, test/, `__tests__`/, e2e/ or cypress/ directory, or a test file name) are reported but do not make the analysis incomplete; a test file that cannot be parsed or is skipped still does.
- Deployment detection reads systemd, Dockerfile, block-style compose, Procfile, supervisord, shell and Python run-script command lines in the repository. package.json scripts and test, CI or dev files never make a deployment known; an ambiguous or run-time application name, a manifest or format it does not interpret (Kubernetes, Helm, `app.yaml`, `fly.toml`, compose flow style, ...), an image whose command is not in the repository, or a reachable file importing modules chosen at run time keeps it unknown, and a known deployment is still not proof of what runs in production.
- `repolens docs generate` and `repolens featuretrace propose` document only what the scan found. OpenAPI paths, methods and path parameters come from route declarations; a request or response schema is named only where the source declares a model, and everything else is listed in `x-repolens-gaps`. The ER diagram shows columns from scanned PostgreSQL DDL and Prisma models and declared foreign keys, not MongoDB fields or ORM-only columns; SQL files apply in path order with drops, renames and nullability changes, but not dropped constraints, and a schema-qualified name is a separate table from the bare one. A Pages Router API route that answers every method is in the `x-repolens-any-method` extension, which OpenAPI viewers do not show. Feature groups are route areas named by their first path segment, not business features. Proposed tags, roles and owners are placeholders for a person's decision, and a proposal that passes `featuretrace audit` has well-formed references, not a verified data flow.
- Generated debugging plans are static caller, route, handler and store candidates, not observed traces. Repository Lens installs no runtime instrumentation. Optional `@functionlens:` comments carry only a stable id and have no runtime behavior; inferred callers and stores remain in the generated index.
- This local process is not a sandbox for hostile repositories or plugins. Target builds, installs and configured commands are not run.
