# Repository Lens analysis

Repository: lms. Supported analysis complete: False.

- Incomplete: JAVASCRIPT_PARSE_ERROR x1 (e.g. tests/api/parent-absences.test.ts:19)
- Incomplete: SQL_PARSE_ERROR x2 (e.g. prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql:23, prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql:29)

Produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter; configuration 26a738faa98a.

7943 nodes, 24585 relationships, 576 analysis diagnostics, 0 findings.

## Linkage map

```mermaid
flowchart TD
    n_concept_75b8eb951d1e6c(["concept: p7-admin"])
    n_postgres_table_77508c97b4c33b[("postgres_table: AgeAssessmentLesson")]
    n_postgres_table_d91ad5dac32b5f[("postgres_table: AgeLessonCompletion")]
    n_postgres_table_6b8a62af43d581[("postgres_table: ApprovalRequest")]
    n_postgres_table_50e3aceebd8db4[("postgres_table: AssessmentAge")]
    n_postgres_table_4d093ec9256b81[("postgres_table: AttendanceRecord")]
    n_postgres_table_0618d8a1fcfd60[("postgres_table: CatchUpPackage")]
    n_postgres_table_a96ed217628ab2[("postgres_table: Center")]
    n_postgres_table_6961c78223ce21[("postgres_table: ClassCohort")]
    n_postgres_table_cac29c9c75919d[("postgres_table: Course")]
    n_postgres_table_e2c182a82f84b8[("postgres_table: Enrollment")]
    n_postgres_table_4d6cf3b4419b2a[("postgres_table: Exercise")]
    n_postgres_table_b04490c41bc4c7[("postgres_table: ExerciseAttempt")]
    n_postgres_table_447c0e37ef54b6[("postgres_table: GamificationProfile")]
    n_postgres_table_125a4cb12acfba[("postgres_table: GuardianConsent")]
    n_postgres_table_527207acbc46ab[("postgres_table: HelpRequest")]
    n_postgres_table_623a1edf1f0eac[("postgres_table: HomeworkAssignment")]
    n_postgres_table_e34b9976bac913[("postgres_table: Invoice")]
    n_postgres_table_42f13cec6e26a8[("postgres_table: Lesson")]
    n_postgres_table_a58308ce6c9ca1[("postgres_table: PaperWork")]
    n_postgres_table_0b90a0650ad599[("postgres_table: Payment")]
    n_postgres_table_45e5dcdb824012[("postgres_table: Refund")]
    n_postgres_table_8f33570a3c1c51[("postgres_table: Session")]
    n_postgres_table_642b130deb9735[("postgres_table: SessionPlanItem")]
    n_postgres_table_de74164594ee25[("postgres_table: StudentAgeAssessment")]
    n_postgres_table_be97ea3fff2291[("postgres_table: StudentSessionEnrollment")]
    n_postgres_table_b5de8682223a2d[("postgres_table: SubjectAssessment")]
    n_postgres_table_02f60646d9cdb2[("postgres_table: Ticket")]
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
    n_postgres_table_125a4cb12acfba -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_125a4cb12acfba -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_125a4cb12acfba -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_125a4cb12acfba -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_447c0e37ef54b6 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_45e5dcdb824012 -->|REFERENCES · exact| n_postgres_table_0b90a0650ad599
    n_postgres_table_45e5dcdb824012 -->|REFERENCES · exact| n_postgres_table_6b8a62af43d581
    n_postgres_table_45e5dcdb824012 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_45e5dcdb824012 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_4d093ec9256b81 -->|REFERENCES · exact| n_postgres_table_8f33570a3c1c51
    n_postgres_table_4d093ec9256b81 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_4d093ec9256b81 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_4d6cf3b4419b2a -->|REFERENCES · exact| n_postgres_table_42f13cec6e26a8
    n_postgres_table_4d6cf3b4419b2a -->|REFERENCES · exact| n_postgres_table_77508c97b4c33b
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
    n_postgres_table_642b130deb9735 -->|REFERENCES · exact| n_postgres_table_4d6cf3b4419b2a
    n_postgres_table_642b130deb9735 -->|REFERENCES · exact| n_postgres_table_77508c97b4c33b
    n_postgres_table_642b130deb9735 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_642b130deb9735 -->|REFERENCES · exact| n_postgres_table_be97ea3fff2291
    n_postgres_table_6961c78223ce21 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_6961c78223ce21 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_6b8a62af43d581 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_6b8a62af43d581 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_6b8a62af43d581 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_77508c97b4c33b -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_8f33570a3c1c51 -->|REFERENCES · exact| n_postgres_table_6961c78223ce21
    n_postgres_table_8f33570a3c1c51 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_8f33570a3c1c51 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_a422a2cfaae6ef -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_a422a2cfaae6ef -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_a58308ce6c9ca1 -->|REFERENCES · exact| n_postgres_table_4d6cf3b4419b2a
    n_postgres_table_a58308ce6c9ca1 -->|REFERENCES · exact| n_postgres_table_642b130deb9735
    n_postgres_table_a58308ce6c9ca1 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_a58308ce6c9ca1 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_a58308ce6c9ca1 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_a58308ce6c9ca1 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_a58308ce6c9ca1 -->|REFERENCES · exact| n_postgres_table_be97ea3fff2291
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
    n_postgres_table_cac29c9c75919d -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_cac29c9c75919d -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
    n_postgres_table_e2c182a82f84b8 -->|REFERENCES · exact| n_postgres_table_a422a2cfaae6ef
    n_postgres_table_e2c182a82f84b8 -->|REFERENCES · exact| n_postgres_table_cac29c9c75919d
    n_postgres_table_e34b9976bac913 -->|REFERENCES · exact| n_postgres_table_a96ed217628ab2
```

Diagram omits 7913 nodes. Use --query to inspect one feature or module.

## Findings

| Priority | Rule | Location | Finding |
|---|---|---|---|
| — | — | — | No findings from the checks that ran. |

## Analysis diagnostics

| Level | Code | Evidence | Action |
|---|---|---|---|
| warning | DANGLING_RELATED | app/layout.tsx:5 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | app/dashboard/supervisor/page.tsx:6 | Correct the path or remove the stale relationship. |
| info | DYNAMIC_HTTP_REQUEST | components/finance/FinanceForms.tsx:29 | Declare the API mapping or review the request wrapper. |
| warning | DANGLING_RELATED | components/help/HelpRequestDetailPage.tsx:5 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/help/HelpRequestList.tsx:5 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/navigation/roleTint.ts:5 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/shell/ParentNav.tsx:6 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/shell/StudentTabs.tsx:5 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/shell/YoungRail.tsx:5 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/student-awards/AwardsView.tsx:4 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/student-home/MiddleHome.tsx:4 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/student-home/TeenHome.tsx:4 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/student-home/YoungHome.tsx:4 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/templates/ListPage.tsx:3 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/templates/PageBody.tsx:3 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/templates/PageBody.tsx:4 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | components/templates/index.ts:3 | Correct the path or remove the stale relationship. |
| info | DYNAMIC_HTTP_REQUEST | components/tickets/TicketDetailControls.tsx:27 | Declare the API mapping or review the request wrapper. |
| warning | DANGLING_RELATED | components/tickets/ticketUi.ts:4 | Correct the path or remove the stale relationship. |
| info | DYNAMIC_HTTP_REQUEST | components/tutoring/StudentWorkspace.tsx:51 | Declare the API mapping or review the request wrapper. |
| info | DYNAMIC_HTTP_REQUEST | components/tutoring/TutorConsole.tsx:130 | Declare the API mapping or review the request wrapper. |
| info | DYNAMIC_HTTP_REQUEST | design_handoff_aetherlearn/designs/support.js:159 | Declare the API mapping or review the request wrapper. |
| info | DYNAMIC_HTTP_REQUEST | design_handoff_aetherlearn/designs/support.js:1206 | Declare the API mapping or review the request wrapper. |
| info | DYNAMIC_HTTP_REQUEST | design_handoff_aetherlearn/designs/support.js:1651 | Declare the API mapping or review the request wrapper. |
| warning | DANGLING_RELATED | lib/parent-child.ts:5 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | lib/design/tokens.ts:5 | Correct the path or remove the stale relationship. |
| warning | SQL_PARSE_ERROR | prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql:23 | Check the SQL dialect, interpolation and parser support. |
| warning | SQL_PARSE_ERROR | prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql:29 | Check the SQL dialect, interpolation and parser support. |
| warning | DANGLING_RELATED | tests/a11y.spec.ts:5 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | tests/touch-targets.spec.ts:4 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | tests/api/design-tokens.test.ts:6 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | tests/api/marketing-routes.test.ts:3 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | tests/api/page-templates.test.ts:3 | Correct the path or remove the stale relationship. |
| warning | JAVASCRIPT_PARSE_ERROR | tests/api/parent-absences.test.ts:19 | Correct the syntax or report a grammar limitation. |
| warning | DANGLING_RELATED | tests/api/student-home.test.ts:4 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | tests/api/student-pages-views.test.ts:3 | Correct the path or remove the stale relationship. |
| warning | DANGLING_RELATED | tests/api/ui-primitives.test.ts:10 | Correct the path or remove the stale relationship. |
| info | EXTERNAL_API_REFERENCE | design_handoff_aetherlearn/designs/icons.js:4 | Review service origin and base-path configuration; list an origin in [impact] api_origins if it is this API. |
| info | AMBIGUOUS_CALL | proxy.ts:9 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | proxy.ts:22 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/admin/analytics/page.tsx:30 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/admin/analytics/page.tsx:31 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/admin/analytics/page.tsx:32 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/admin/analytics/page.tsx:39 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/admin/classes/page.tsx:42 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/admin/courses/page.tsx:44 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/admin/login-logs/page.tsx:37 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/admin/users/page.tsx:43 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/academic/classes/route.ts:24 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/academic/classes/[id]/members/route.ts:102 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/academic/help-requests/route.ts:31 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/academic/homework/route.ts:28 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/academic/homework/batch/route.ts:94 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/academic/homework/batch/route.ts:95 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/academic/homework/batch/route.ts:131 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/academic/homework/batch/route.ts:150 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/academic/paper-work/route.ts:37 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/academic/paper-work/route.ts:42 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/academic/sessions/by-date/route.ts:17 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/finance/fee-plans/route.ts:34 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/finance/fee-plans/[id]/route.ts:195 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/finance/invoices/route.ts:39 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/finance/invoices/route.ts:192 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/finance/invoices/route.ts:197 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/finance/invoices/route.ts:210 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/finance/refunds/route.ts:36 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/finance/refunds/route.ts:146 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/finance/refunds/route.ts:157 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/governance/approvals/route.ts:35 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/tickets/route.ts:47 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/tickets/route.ts:173 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/assessment-export/route.ts:18 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/assessment-grid/route.ts:80 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/assessment-grid/route.ts:208 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/assessment-grid/route.ts:210 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/assessment-grid/route.ts:262 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/assessment-kpis/route.ts:32 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/assessment-kpis/route.ts:88 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/assessment-levels/route.ts:19 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/assessment-levels/[id]/lessons/route.ts:40 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/assessments/route.ts:145 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/award-redemptions/route.ts:16 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/awards/route.ts:20 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/awards/[id]/route.ts:231 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/exercises/[id]/submit/route.ts:156 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/marking-queue/route.ts:19 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/promotion-tests/route.ts:51 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/promotion-tests/[id]/attempts/route.ts:75 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/student-goals/route.ts:22 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/student-placements/route.ts:31 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/student-traits/route.ts:95 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/students/[id]/next-content/route.ts:19 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/students/[id]/next-content/route.ts:166 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/supervisor-overview/export/route.ts:17 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/tutor-notes/route.ts:27 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/api/v1/tutor-stars/route.ts:65 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/page.tsx:43 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/page.tsx:44 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/page.tsx:45 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/parent/page.tsx:63 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/parent/page.tsx:147 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/parent/assessment/page.tsx:49 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/parent/payments/page.tsx:45 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/parent/permissions/page.tsx:39 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/parent/sessions/page.tsx:33 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/student/layout.tsx:33 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/student/homework/page.tsx:41 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/student/homework/page.tsx:43 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/assessment-analytics/page.tsx:53 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/assessment-analytics/page.tsx:78 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/assessment-analytics/page.tsx:80 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/assessment-analytics/page.tsx:85 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/assessment-analytics/page.tsx:90 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/assessment-kpis/page.tsx:39 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/assessment-kpis/page.tsx:45 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/assessment-kpis/page.tsx:67 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/assessment-risk/page.tsx:38 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/class-assessment/[classId]/page.tsx:168 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/fees/page.tsx:74 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/fees/invoices/[id]/page.tsx:141 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/fees/invoices/[id]/page.tsx:142 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/governance/approvals/page.tsx:52 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/governance/audit/page.tsx:59 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/governance/audit/page.tsx:66 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/help/page.tsx:52 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/today/page.tsx:36 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/transactions/page.tsx:53 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/supervisor/transactions/page.tsx:53 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/assessment/AssessmentGridClient.tsx:282 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/assessment/AssessmentGridClient.tsx:289 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/catchups/page.tsx:37 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/catchups/page.tsx:40 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/content-library/page.tsx:42 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/content-library/page.tsx:42 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/history/page.tsx:45 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/resources/page.tsx:20 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/resources/page.tsx:21 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/sessions/page.tsx:192 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/sessions/[id]/page.tsx:80 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/sessions/[id]/live/page.tsx:121 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | app/dashboard/tutor/students/page.tsx:53 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/dashboard/config/dashboardActions.ts:580 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/help/HelpQueue.tsx:47 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/help/HelpRequestList.tsx:44 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/list/SearchBox.tsx:36 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/list/useUrlParam.ts:13 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/list/useUrlParam.ts:20 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/navigation/AppShell.tsx:58 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/student-home/MiddleHome.tsx:94 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/tickets/TicketDetailControls.tsx:60 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/tickets/TicketDetailControls.tsx:74 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/tickets/TicketListPage.tsx:78 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/tutoring/DeviceCheck.tsx:26 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/tutoring/PaperMarkForm.tsx:38 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/tutoring/PaperUpload.tsx:30 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/tutoring/PaperUpload.tsx:34 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/tutoring/PlanSessionForm.tsx:96 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/tutoring/PlanSessionForm.tsx:98 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/video/MultiStudentVideoGrid.tsx:87 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/video/MultiStudentVideoGrid.tsx:89 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | components/video/MultiStudentVideoGrid.tsx:163 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | contexts/ThemeContext.tsx:39 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | contexts/ThemeContext.tsx:40 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/icons.js:4 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:159 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:174 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:175 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:180 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:193 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:197 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:198 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:516 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:517 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:538 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:547 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:566 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:576 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:585 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:632 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:637 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:654 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:687 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:740 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:812 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:869 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:922 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:951 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:977 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:985 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:994 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1004 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1007 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1020 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1030 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1046 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1111 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1117 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1119 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1123 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1126 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1195 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1197 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1205 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1208 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1230 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1241 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1254 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1258 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1265 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1285 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1320 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1328 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1342 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1344 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1424 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1441 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1467 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1477 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1481 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1573 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1586 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1628 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1633 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1634 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1637 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1643 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1651 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1662 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1688 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1699 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1702 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1723 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1726 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1737 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1738 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1741 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1753 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1757 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1758 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1762 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1780 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1783 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1786 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1795 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1797 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1806 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | design_handoff_aetherlearn/designs/support.js:1806 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/admin-login-log.ts:21 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/exercises.ts:189 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/exercises.ts:255 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/exercises.ts:256 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/gamification-utils.ts:57 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/gamification-utils.ts:79 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/gamification-utils.ts:104 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/navigation.ts:211 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/parent-sessions.ts:100 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/query-helpers.ts:122 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/request-ip.ts:16 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/student-home-data.ts:150 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/student-home-data.ts:151 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/student-home.ts:199 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/student-pages.ts:167 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/student-pages.ts:185 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor-analytics.ts:219 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor-analytics.ts:219 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor-analytics.ts:342 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor-analytics.ts:345 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/video-service.ts:149 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/video-service.ts:171 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/video-service.ts:194 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/video-service.ts:239 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/video-service.ts:267 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/video-service.ts:294 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/video-service.ts:316 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/video-service.ts:343 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/video-service.ts:367 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/academic/curriculum.ts:25 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/academic/curriculum.ts:26 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/academic/curriculum.ts:28 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/academic/curriculum.ts:66 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/academic/curriculum.ts:67 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/academic/tutor-actions.ts:52 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marketing/features.ts:215 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marking/load.ts:108 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marking/load.ts:125 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marking/load.ts:296 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marking/load.ts:297 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marking/tutor-load.ts:123 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marking/tutor-load.ts:124 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marking/tutor-load.ts:125 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marking/tutor-load.ts:148 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marking/tutor-load.ts:150 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marking/tutor-load.ts:151 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marking/tutor-load.ts:152 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/marking/tutor-load.ts:201 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/rewards/load.ts:24 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/assessment-analytics.ts:14 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/assessment-analytics.ts:17 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/overview.ts:82 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/overview.ts:115 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/overview.ts:116 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/overview.ts:208 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/overview.ts:208 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/overview.ts:214 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/overview.ts:247 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/overview.ts:263 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/overview.ts:265 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/overview.ts:268 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/overview.ts:277 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/overview.ts:282 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/risk-view.ts:33 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/risk-view.ts:35 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/risk-view.ts:36 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/risk-view.ts:38 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/risk-view.ts:38 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/risk.ts:59 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/risk.ts:76 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/risk.ts:78 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/risk.ts:80 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/supervisor/risk.ts:87 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/tutoring/run-sheet.ts:119 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/tutoring/session-capacity.ts:44 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/tutoring/session-views.ts:108 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/tutoring/session-views.ts:108 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | lib/tutoring/session-views.ts:121 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | prisma/seed-demo-term.ts:188 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | prisma/seed-demo-term.ts:188 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | prisma/seed-demo-term.ts:194 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | prisma/seed-demo-term.ts:243 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | prisma/seed-demo-term.ts:263 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | prisma/seed-demo-term.ts:276 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | prisma/seed-demo-term.ts:285 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api-health.spec.ts:13 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api-health.spec.ts:18 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api-health.spec.ts:27 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api-health.spec.ts:39 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api-health.spec.ts:44 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api-health.spec.ts:49 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api-health.spec.ts:54 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api-health.spec.ts:59 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api-health.spec.ts:64 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:43 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:49 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:60 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:76 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:87 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:97 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:117 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:127 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:137 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:146 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:160 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:170 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:176 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:194 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:207 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:222 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:232 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:242 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:259 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:266 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:284 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:291 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:310 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:332 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:342 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:348 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:360 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:371 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:382 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:398 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:408 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:417 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:428 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:443 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-api.spec.ts:452 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase3-ui.spec.ts:189 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase3-ui.spec.ts:262 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase4.spec.ts:157 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase4.spec.ts:183 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase4.spec.ts:206 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase4.spec.ts:226 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase4.spec.ts:236 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase4.spec.ts:247 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase4.spec.ts:253 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase4.spec.ts:266 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase5-6.spec.ts:45 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase5-6.spec.ts:108 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase5-6.spec.ts:109 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase5-6.spec.ts:158 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase5-6.spec.ts:170 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase5-6.spec.ts:251 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase5-6.spec.ts:277 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase5-6.spec.ts:278 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase5-6.spec.ts:289 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase7-8.spec.ts:76 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase7-8.spec.ts:145 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase7-8.spec.ts:162 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase7-8.spec.ts:183 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-phase7-8.spec.ts:196 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-ui.spec.ts:88 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-ui.spec.ts:196 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-ui.spec.ts:242 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessment-ui.spec.ts:253 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessor-queue.spec.ts:17 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessor-queue.spec.ts:24 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/assessor-queue.spec.ts:35 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/dead-ends.spec.ts:30 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/help-inbox.spec.ts:123 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/marking-queue.spec.ts:17 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/marking-queue.spec.ts:30 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/marking-queue.spec.ts:52 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/marking-queue.spec.ts:53 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/my-day-links.spec.ts:77 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/new-screens.spec.ts:84 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/tutoring-console.spec.ts:36 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/tutoring-console.spec.ts:42 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/tutoring-levels.spec.ts:24 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/tutoring-paper.spec.ts:69 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/tutoring-paper.spec.ts:77 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/tutoring-plan.spec.ts:45 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/tutoring-workspace.spec.ts:71 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/tutoring-workspace.spec.ts:87 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/ux-cards.spec.ts:14 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/ux-cards.spec.ts:26 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:39 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:50 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:63 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:68 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:95 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:106 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:122 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:138 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:156 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:165 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:181 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:192 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:203 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:217 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:232 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:248 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:267 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:281 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:296 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:306 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/v1-api.spec.ts:319 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/video-sessions.spec.ts:257 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/video-sessions.spec.ts:262 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/video-sessions.spec.ts:351 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/video-sessions.spec.ts:370 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/young-band.spec.ts:49 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/young-band.spec.ts:101 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/young-band.spec.ts:101 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/client-boundary.test.ts:46 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/demo-term-seed.test.ts:37 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/demo-term-seed.test.ts:37 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/exercise-grading.test.ts:155 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/help-requests.test.ts:269 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/list-rollout.test.ts:31 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/list-rollout.test.ts:34 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/list-rollout.test.ts:37 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/list-rollout.test.ts:42 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/list-rollout.test.ts:46 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/list-rollout.test.ts:82 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/list-rollout.test.ts:88 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/list-rollout.test.ts:99 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/list-rollout.test.ts:102 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/list-rollout.test.ts:136 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/list-rollout.test.ts:139 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/list-rollout.test.ts:145 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/marking-claim.test.ts:39 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/navigation.test.ts:100 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/p7-admin-pages.test.ts:106 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/supervisor-export.test.ts:104 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/supervisor-export.test.ts:107 | Treat this edge as a candidate until imports or type information resolve it. |
| info | AMBIGUOUS_CALL | tests/api/tutoring-paper.test.ts:262 | Treat this edge as a candidate until imports or type information resolve it. |
| info | DYNAMIC_HTTP_REQUEST | lib/video-service.ts:333 | Spell more of the path at the call site, or declare the API mapping. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/centre-settings/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/centre-settings/gamification/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/centre-settings/privacy/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/centre-settings/supervisor-money/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/classes/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/classes/[id]/schedule/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/help-requests/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/help-requests/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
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
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/[sessionId]/visits/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/academic/sessions/by-date/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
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
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/gamification/award-badge/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/gamification/award-xp/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/governance/approvals/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/health/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/notifications/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/notifications/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/video/create/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/video/create/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/sessions/[id]/video/token/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/[id]/comments/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/[id]/comments/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/tickets/[id]/escalate/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/users/me/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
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
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/consents/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/exercises/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/group-goals/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/lessons/[lessonId]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/marking-queue/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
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
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/students/[id]/next-content/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/tutor-notes/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/tutor-notes/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/tutor-notes/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/tutor-notes/[id]/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| info | API_HANDLER_WITHOUT_STATIC_CALLER | app/api/v1/tutor-stars/route.ts | Confirm whether this is external, scheduled, dynamically invoked, or unreachable. |
| warning | API_CALL_WITHOUT_HANDLER | POST /api/v1/help-requests | Check API prefixes, dynamic path normalization, proxy routes, or a missing backend handler. |
| warning | API_CALL_WITHOUT_HANDLER | PATCH /api/v1/homework/{dynamic} | Check API prefixes, dynamic path normalization, proxy routes, or a missing backend handler. |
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
