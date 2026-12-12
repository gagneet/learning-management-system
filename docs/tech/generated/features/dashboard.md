<!-- produced by repolens 0.3.0 caa2bc821d20 source 8cf541b77cd0 extras sqlglot,tree-sitter -->
# Feature group: dashboard

A feature group is a route area named by its first path segment, not a business feature. Rename it and write its purpose; the facts below are what the source shows.

> The analysis was incomplete, so this page may miss evidence. See index.md.

```mermaid
mindmap
  root(("dashboard"))
    m2["Pages"]
      m3["/dashboard/supervisor/help"]
      m4["/dashboard/student/awards"]
      m5["/dashboard/tutor/homework/new"]
      m6["/dashboard/tutor/attendance/#123;sessionId#125;"]
      m7["/dashboard/supervisor/assessment-risk"]
      m8["/dashboard/supervisor/class-assessment"]
      m9["/dashboard/student"]
      m10["/dashboard/student/sessions"]
      m11["/dashboard/parent/permissions"]
      m12["/dashboard/parent/sessions/#123;id#125;"]
      m13["/dashboard/tutor/students/#123;studentId#125;/assessment/report"]
      m14["/dashboard/tutor/sessions"]
      m15["/dashboard/tutor/marking"]
      m16["/dashboard/student/catchups"]
      m17["/dashboard/tutor/sessions/#123;id#125;/live"]
      m18["/dashboard/supervisor/rewards/catalogue"]
      m19["/dashboard/tutor/students/#123;studentId#125;/promote"]
      m20["/dashboard/tutor"]
      m21["/dashboard/supervisor/help/#123;id#125;"]
      m22["/dashboard/parent"]
      m23["/dashboard/student/lessons/#123;lessonId#125;"]
      m24["/dashboard/tutor/history"]
      m25["/dashboard/supervisor/governance/audit"]
      m26["/dashboard/assessor"]
      m27["/dashboard/tutor/help/#123;id#125;"]
      m1["… 65 more in the tables below"]
    m29["Code: service"]
      m30["components/help/HelpQueue.tsx"]
      m31["components/rewards/RewardsToHandOut.tsx"]
      m32["components/tickets/TicketDetailPage.tsx"]
      m33["components/tickets/TicketListPage.tsx"]
      m34["lib/academic/curriculum.ts"]
      m35["lib/academic/promotion-readiness-db.ts"]
      m36["lib/centre-scope.ts"]
      m37["lib/curriculum/lesson-plan-db.ts"]
      m38["lib/curriculum/step-store.ts"]
      m39["lib/curriculum/student-lesson-db.ts"]
      m40["lib/help-detail.ts"]
      m41["lib/marking/load.ts"]
      m42["lib/marking/ownership-db.ts"]
      m43["lib/marking/tutor-load.ts"]
      m44["lib/parent-invoice.ts"]
      m45["lib/request-cache.ts"]
      m46["lib/rewards/load.ts"]
      m47["lib/student-context.ts"]
      m48["lib/student-home-data.ts"]
      m49["lib/student-news.ts"]
      m50["lib/supervisor/overview.ts"]
      m51["lib/supervisor/risk.ts"]
      m52["lib/tutor-student-access.ts"]
      m53["lib/tutoring/close-settings.ts"]
      m54["lib/tutoring/consent.ts"]
      m28["… 4 more in the tables below"]
    m56["Code: model"]
      m57["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m58["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m59["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m60["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m61["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m62["prisma/migrations/20261201040000_work_record/migration.sql"]
      m63["prisma/migrations/20261201050000_session_plan/migration.sql"]
      m64["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m65["prisma/migrations/20261201090000_paper_work/migration.sql"]
      m66["prisma/migrations/20261201120000_guardian_consent/migration.sql"]
      m67["prisma/migrations/20261201150000_spelling_age/migration.sql"]
      m68["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m69["prisma/migrations/20261202120000_assessor_role/migration.sql"]
      m70["prisma/migrations/20261202150000_rewards_mastery/migration.sql"]
      m71["prisma/migrations/20261202170000_rewards_keep_history/migration.sql"]
      m72["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m73["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m74["prisma/migrations/20261208160000_plan_item_carry_over/migration.sql"]
      m75["prisma/migrations/20261208170000_attempt_first_try/migration.sql"]
      m76["prisma/migrations/20261208180000_session_report/migration.sql"]
      m77["prisma/migrations/20261209120000_fee_plan_currency_aud/migration.sql"]
      m78["prisma/migrations/20261209130000_attendance_location/migration.sql"]
      m79["prisma/migrations/20261209140000_attendance_parent_notice/migration.sql"]
      m80["prisma/migrations/20261209143000_academic_profile_mastery_rules/migration.sql"]
      m81["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m55["… 7 more in the tables below"]
    m83["Code: frontend"]
      m84["app/dashboard/assessor/moderation/page.tsx"]
      m85["app/dashboard/assessor/page.tsx"]
      m86["app/dashboard/assessor/promotions/page.tsx"]
      m87["app/dashboard/assessor/rubrics/page.tsx"]
      m88["app/dashboard/assessor/turnaround/page.tsx"]
      m89["app/dashboard/page.tsx"]
      m90["app/dashboard/parent/assessment/page.tsx"]
      m91["app/dashboard/parent/page.tsx"]
      m92["app/dashboard/parent/payments/#91;id#93;/page.tsx"]
      m93["app/dashboard/parent/payments/page.tsx"]
      m94["app/dashboard/parent/permissions/page.tsx"]
      m95["app/dashboard/parent/reports/#91;id#93;/page.tsx"]
      m96["app/dashboard/parent/sessions/#91;id#93;/page.tsx"]
      m97["app/dashboard/parent/sessions/page.tsx"]
      m98["app/dashboard/parent/tickets/#91;id#93;/page.tsx"]
      m99["app/dashboard/parent/tickets/page.tsx"]
      m100["app/dashboard/profile/page.tsx"]
      m101["app/dashboard/settings/page.tsx"]
      m102["app/dashboard/student/assessment/#91;placementId#93;/lesson/#91;lessonId#93;/page.tsx"]
      m103["app/dashboard/student/assessment/page.tsx"]
      m104["app/dashboard/student/awards/page.tsx"]
      m105["app/dashboard/student/catchups/#91;id#93;/page.tsx"]
      m106["app/dashboard/student/catchups/page.tsx"]
      m107["app/dashboard/student/exercises/#91;id#93;/page.tsx"]
      m108["app/dashboard/student/gamification/page.tsx"]
      m82["… 65 more in the tables below"]
    m110["Stores"]
      m111["User (PostgreSQL table)"]
      m112["Center (PostgreSQL table)"]
      m113["HelpRequest (PostgreSQL table)"]
      m114["AuditEvent (PostgreSQL table)"]
      m115["GamificationProfile (PostgreSQL table)"]
      m116["Award (PostgreSQL table)"]
      m117["AwardRedemption (PostgreSQL table)"]
      m118["Session (PostgreSQL table)"]
      m119["Exercise (PostgreSQL table)"]
      m120["PlatformSetting (PostgreSQL table)"]
      m121["AcademicProfile (PostgreSQL table)"]
      m122["StudentSessionEnrollment (PostgreSQL table)"]
      m123["AttendanceRecord (PostgreSQL table)"]
      m124["StudentAgeAssessment (PostgreSQL table)"]
      m125["AgeLessonCompletion (PostgreSQL table)"]
      m126["CatchUpPackage (PostgreSQL table)"]
      m127["ClassCohort (PostgreSQL table)"]
      m128["AgeAssessmentLesson (PostgreSQL table)"]
      m129["Notification (PostgreSQL table)"]
      m130["GroupGoal (PostgreSQL table)"]
      m131["HomeworkAssignment (PostgreSQL table)"]
      m132["TutorNote (PostgreSQL table)"]
      m133["BadgeAward (PostgreSQL table)"]
      m134["TutorStar (PostgreSQL table)"]
      m135["StudentGoal (PostgreSQL table)"]
      m109["… 29 more in the tables below"]
```

## Endpoints

None found.

## Pages

| Route | File |
|---|---|
| `/dashboard/supervisor/help` | app/dashboard/supervisor/help/page.tsx |
| `/dashboard/student/awards` | app/dashboard/student/awards/page.tsx |
| `/dashboard/tutor/homework/new` | app/dashboard/tutor/homework/new/page.tsx |
| `/dashboard/tutor/attendance/{sessionId}` | app/dashboard/tutor/attendance/[sessionId]/page.tsx |
| `/dashboard/supervisor/assessment-risk` | app/dashboard/supervisor/assessment-risk/page.tsx |
| `/dashboard/supervisor/class-assessment` | app/dashboard/supervisor/class-assessment/page.tsx |
| `/dashboard/student` | app/dashboard/student/page.tsx |
| `/dashboard/student/sessions` | app/dashboard/student/sessions/page.tsx |
| `/dashboard/parent/permissions` | app/dashboard/parent/permissions/page.tsx |
| `/dashboard/parent/sessions/{id}` | app/dashboard/parent/sessions/[id]/page.tsx |
| `/dashboard/tutor/students/{studentId}/assessment/report` | app/dashboard/tutor/students/[studentId]/assessment/report/page.tsx |
| `/dashboard/tutor/sessions` | app/dashboard/tutor/sessions/page.tsx |
| `/dashboard/tutor/marking` | app/dashboard/tutor/marking/page.tsx |
| `/dashboard/student/catchups` | app/dashboard/student/catchups/page.tsx |
| `/dashboard/tutor/sessions/{id}/live` | app/dashboard/tutor/sessions/[id]/live/page.tsx |
| `/dashboard/supervisor/rewards/catalogue` | app/dashboard/supervisor/rewards/catalogue/page.tsx |
| `/dashboard/tutor/students/{studentId}/promote` | app/dashboard/tutor/students/[studentId]/promote/page.tsx |
| `/dashboard/tutor` | app/dashboard/tutor/page.tsx |
| `/dashboard/supervisor/help/{id}` | app/dashboard/supervisor/help/[id]/page.tsx |
| `/dashboard/parent` | app/dashboard/parent/page.tsx |
| `/dashboard/student/lessons/{lessonId}` | app/dashboard/student/lessons/[lessonId]/page.tsx |
| `/dashboard/tutor/history` | app/dashboard/tutor/history/page.tsx |
| `/dashboard/supervisor/governance/audit` | app/dashboard/supervisor/governance/audit/page.tsx |
| `/dashboard/assessor` | app/dashboard/assessor/page.tsx |
| `/dashboard/tutor/help/{id}` | app/dashboard/tutor/help/[id]/page.tsx |
| `/dashboard/settings` | app/dashboard/settings/page.tsx |
| `/dashboard/supervisor/today` | app/dashboard/supervisor/today/page.tsx |
| `/dashboard/tutor/lessons` | app/dashboard/tutor/lessons/page.tsx |
| `/dashboard/tutor/skill-map` | app/dashboard/tutor/skill-map/page.tsx |
| `/dashboard/student/assessment/{placementId}/lesson/{lessonId}` | app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/page.tsx |
| `/dashboard/parent/sessions` | app/dashboard/parent/sessions/page.tsx |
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
| `/dashboard/tutor/students/{studentId}/checks` | app/dashboard/tutor/students/[studentId]/checks/page.tsx |
| `/dashboard/tutor/catchups/{id}` | app/dashboard/tutor/catchups/[id]/page.tsx |
| `/dashboard/tutor/content-library` | app/dashboard/tutor/content-library/page.tsx |
| `/dashboard/parent/reports/{id}` | app/dashboard/parent/reports/[id]/page.tsx |
| `/dashboard/supervisor/fees` | app/dashboard/supervisor/fees/page.tsx |
| `/dashboard/tutor/students/{studentId}` | app/dashboard/tutor/students/[studentId]/page.tsx |
| `/dashboard/assessor/promotions` | app/dashboard/assessor/promotions/page.tsx |
| `/dashboard/tutor/courses` | app/dashboard/tutor/courses/page.tsx |
| `/dashboard/supervisor/governance/approvals` | app/dashboard/supervisor/governance/approvals/page.tsx |
| `/dashboard/supervisor/tickets` | app/dashboard/supervisor/tickets/page.tsx |
| `/dashboard/tutor/resources` | app/dashboard/tutor/resources/page.tsx |
| `/dashboard/tutor/homework` | app/dashboard/tutor/homework/page.tsx |
| `/dashboard/tutor/planner` | app/dashboard/tutor/planner/page.tsx |
| `/dashboard/supervisor` | app/dashboard/supervisor/page.tsx |
| `/dashboard/tutor/catchups` | app/dashboard/tutor/catchups/page.tsx |
| `/dashboard/parent/assessment` | app/dashboard/parent/assessment/page.tsx |
| `/dashboard/student/session/{sessionId}` | app/dashboard/student/session/[sessionId]/page.tsx |
| `/dashboard` | app/dashboard/page.tsx |
| `/dashboard/tutor/sessions/{id}/labels` | app/dashboard/tutor/sessions/[id]/labels/page.tsx |
| `/dashboard/parent/payments` | app/dashboard/parent/payments/page.tsx |
| `/dashboard/student/goals` | app/dashboard/student/goals/page.tsx |
| `/dashboard/supervisor/class-assessment/{classId}` | app/dashboard/supervisor/class-assessment/[classId]/page.tsx |
| `/dashboard/tutor/suggestions` | app/dashboard/tutor/suggestions/page.tsx |
| `/dashboard/tutor/students/{studentId}/assessment` | app/dashboard/tutor/students/[studentId]/assessment/page.tsx |
| `/dashboard/parent/tickets` | app/dashboard/parent/tickets/page.tsx |
| `/dashboard/tutor/homework/{id}` | app/dashboard/tutor/homework/[id]/page.tsx |
| `/dashboard/supervisor/tickets/{id}` | app/dashboard/supervisor/tickets/[id]/page.tsx |
| `/dashboard/parent/tickets/{id}` | app/dashboard/parent/tickets/[id]/page.tsx |
| `/dashboard/assessor/moderation` | app/dashboard/assessor/moderation/page.tsx |
| `/dashboard/student/catchups/{id}` | app/dashboard/student/catchups/[id]/page.tsx |
| `/dashboard/student/exercises/{id}` | app/dashboard/student/exercises/[id]/page.tsx |
| `/dashboard/assessor/rubrics` | app/dashboard/assessor/rubrics/page.tsx |
| `/dashboard/tutor/tickets` | app/dashboard/tutor/tickets/page.tsx |
| `/dashboard/assessor/turnaround` | app/dashboard/assessor/turnaround/page.tsx |
| `/dashboard/supervisor/fees/invoices/{id}` | app/dashboard/supervisor/fees/invoices/[id]/page.tsx |
| `/dashboard/supervisor/reports` | app/dashboard/supervisor/reports/page.tsx |
| `/dashboard/supervisor/assessment-analytics` | app/dashboard/supervisor/assessment-analytics/page.tsx |
| `/dashboard/student/help/{id}` | app/dashboard/student/help/[id]/page.tsx |
| `/dashboard/tutor/lessons/{lessonId}/suggest` | app/dashboard/tutor/lessons/[lessonId]/suggest/page.tsx |
| `/dashboard/tutor/help` | app/dashboard/tutor/help/page.tsx |
| `/dashboard/tutor/rewards` | app/dashboard/tutor/rewards/page.tsx |
| `/dashboard/student/homework` | app/dashboard/student/homework/page.tsx |
| `/dashboard/tutor/sessions/{id}/video` | app/dashboard/tutor/sessions/[id]/video/page.tsx |
| `/dashboard/supervisor/rewards` | app/dashboard/supervisor/rewards/page.tsx |
| `/dashboard/tutor/sessions/{id}` | app/dashboard/tutor/sessions/[id]/page.tsx |
| `/dashboard/parent/payments/{id}` | app/dashboard/parent/payments/[id]/page.tsx |

## Files by layer

| File | Layer |
|---|---|
| app/dashboard/assessor/moderation/page.tsx | frontend |
| app/dashboard/assessor/page.tsx | frontend |
| app/dashboard/assessor/promotions/page.tsx | frontend |
| app/dashboard/assessor/rubrics/page.tsx | frontend |
| app/dashboard/assessor/turnaround/page.tsx | frontend |
| app/dashboard/page.tsx | frontend |
| app/dashboard/parent/assessment/page.tsx | frontend |
| app/dashboard/parent/page.tsx | frontend |
| app/dashboard/parent/payments/[id]/page.tsx | frontend |
| app/dashboard/parent/payments/page.tsx | frontend |
| app/dashboard/parent/permissions/page.tsx | frontend |
| app/dashboard/parent/reports/[id]/page.tsx | frontend |
| app/dashboard/parent/sessions/[id]/page.tsx | frontend |
| app/dashboard/parent/sessions/page.tsx | frontend |
| app/dashboard/parent/tickets/[id]/page.tsx | frontend |
| app/dashboard/parent/tickets/page.tsx | frontend |
| app/dashboard/profile/page.tsx | frontend |
| app/dashboard/settings/page.tsx | frontend |
| app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/page.tsx | frontend |
| app/dashboard/student/assessment/page.tsx | frontend |
| app/dashboard/student/awards/page.tsx | frontend |
| app/dashboard/student/catchups/[id]/page.tsx | frontend |
| app/dashboard/student/catchups/page.tsx | frontend |
| app/dashboard/student/exercises/[id]/page.tsx | frontend |
| app/dashboard/student/gamification/page.tsx | frontend |
| app/dashboard/student/goals/page.tsx | frontend |
| app/dashboard/student/help/[id]/page.tsx | frontend |
| app/dashboard/student/help/page.tsx | frontend |
| app/dashboard/student/homework/page.tsx | frontend |
| app/dashboard/student/lessons/[lessonId]/page.tsx | frontend |
| app/dashboard/student/page.tsx | frontend |
| app/dashboard/student/session/[sessionId]/page.tsx | frontend |
| app/dashboard/student/sessions/page.tsx | frontend |
| app/dashboard/supervisor/assessment-analytics/page.tsx | frontend |
| app/dashboard/supervisor/assessment-kpis/page.tsx | frontend |
| app/dashboard/supervisor/assessment-risk/page.tsx | frontend |
| app/dashboard/supervisor/class-assessment/[classId]/page.tsx | frontend |
| app/dashboard/supervisor/class-assessment/page.tsx | frontend |
| app/dashboard/supervisor/fees/invoices/[id]/page.tsx | frontend |
| app/dashboard/supervisor/fees/page.tsx | frontend |
| app/dashboard/supervisor/governance/approvals/page.tsx | frontend |
| app/dashboard/supervisor/governance/audit/page.tsx | frontend |
| app/dashboard/supervisor/help/[id]/page.tsx | frontend |
| app/dashboard/supervisor/help/page.tsx | frontend |
| app/dashboard/supervisor/page.tsx | frontend |
| app/dashboard/supervisor/reports/page.tsx | frontend |
| app/dashboard/supervisor/rewards/catalogue/page.tsx | frontend |
| app/dashboard/supervisor/rewards/page.tsx | frontend |
| app/dashboard/supervisor/tickets/[id]/page.tsx | frontend |
| app/dashboard/supervisor/tickets/page.tsx | frontend |
| app/dashboard/supervisor/today/page.tsx | frontend |
| app/dashboard/supervisor/transactions/page.tsx | frontend |
| app/dashboard/tutor/assessment/page.tsx | frontend |
| app/dashboard/tutor/assessments/create/page.tsx | frontend |
| app/dashboard/tutor/attendance/[sessionId]/page.tsx | frontend |
| app/dashboard/tutor/catchups/[id]/page.tsx | frontend |
| app/dashboard/tutor/catchups/page.tsx | frontend |
| app/dashboard/tutor/content-library/page.tsx | frontend |
| app/dashboard/tutor/courses/page.tsx | frontend |
| app/dashboard/tutor/help/[id]/page.tsx | frontend |
| app/dashboard/tutor/help/page.tsx | frontend |
| app/dashboard/tutor/history/page.tsx | frontend |
| app/dashboard/tutor/homework/[id]/page.tsx | frontend |
| app/dashboard/tutor/homework/new/page.tsx | frontend |
| app/dashboard/tutor/homework/page.tsx | frontend |
| app/dashboard/tutor/lessons/[lessonId]/suggest/page.tsx | frontend |
| app/dashboard/tutor/lessons/page.tsx | frontend |
| app/dashboard/tutor/marking/page.tsx | frontend |
| app/dashboard/tutor/my-day/page.tsx | frontend |
| app/dashboard/tutor/page.tsx | frontend |
| app/dashboard/tutor/planner/page.tsx | frontend |
| app/dashboard/tutor/resources/assessments/page.tsx | frontend |
| app/dashboard/tutor/resources/page.tsx | frontend |
| app/dashboard/tutor/resources/templates/page.tsx | frontend |
| app/dashboard/tutor/rewards/page.tsx | frontend |
| app/dashboard/tutor/sessions/[id]/labels/page.tsx | frontend |
| app/dashboard/tutor/sessions/[id]/live/page.tsx | frontend |
| app/dashboard/tutor/sessions/[id]/page.tsx | frontend |
| app/dashboard/tutor/sessions/[id]/video/page.tsx | frontend |
| app/dashboard/tutor/sessions/page.tsx | frontend |
| app/dashboard/tutor/skill-map/page.tsx | frontend |
| app/dashboard/tutor/students/[studentId]/assessment/page.tsx | frontend |
| app/dashboard/tutor/students/[studentId]/assessment/report/page.tsx | frontend |
| app/dashboard/tutor/students/[studentId]/checks/page.tsx | frontend |
| app/dashboard/tutor/students/[studentId]/page.tsx | frontend |
| app/dashboard/tutor/students/[studentId]/promote/page.tsx | frontend |
| app/dashboard/tutor/students/page.tsx | frontend |
| app/dashboard/tutor/suggestions/page.tsx | frontend |
| app/dashboard/tutor/tickets/[id]/page.tsx | frontend |
| app/dashboard/tutor/tickets/page.tsx | frontend |
| components/help/HelpQueue.tsx | service |
| components/rewards/RewardsToHandOut.tsx | service |
| components/tickets/TicketDetailPage.tsx | service |
| components/tickets/TicketListPage.tsx | service |
| lib/academic/curriculum.ts | service |
| lib/academic/promotion-readiness-db.ts | service |
| lib/centre-scope.ts | service |
| lib/curriculum/lesson-plan-db.ts | service |
| lib/curriculum/step-store.ts | service |
| lib/curriculum/student-lesson-db.ts | service |
| lib/help-detail.ts | service |
| lib/marking/load.ts | service |
| lib/marking/ownership-db.ts | service |
| lib/marking/tutor-load.ts | service |
| lib/parent-invoice.ts | service |
| lib/request-cache.ts | service |
| lib/rewards/load.ts | service |
| lib/student-context.ts | service |
| lib/student-home-data.ts | service |
| lib/student-news.ts | service |
| lib/supervisor/overview.ts | service |
| lib/supervisor/risk.ts | service |
| lib/tutor-student-access.ts | service |
| lib/tutoring/close-settings.ts | service |
| lib/tutoring/consent.ts | service |
| lib/tutoring/mastery-rules-db.ts | service |
| lib/tutoring/run-sheet-load.ts | service |
| lib/tutoring/workspace.ts | service |
| lib/tutoring/wrap-up-load.ts | service |
| prisma/migrations/20260412232000_baseline_existing_schema/migration.sql | model |
| prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql | model |
| prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql | model |
| prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migration.sql | model |
| prisma/migrations/20261201030000_tutoring_group_size/migration.sql | model |
| prisma/migrations/20261201040000_work_record/migration.sql | model |
| prisma/migrations/20261201050000_session_plan/migration.sql | model |
| prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql | model |
| prisma/migrations/20261201090000_paper_work/migration.sql | model |
| prisma/migrations/20261201120000_guardian_consent/migration.sql | model |
| prisma/migrations/20261201150000_spelling_age/migration.sql | model |
| prisma/migrations/20261202090000_gamification_consolidate/migration.sql | model |
| prisma/migrations/20261202120000_assessor_role/migration.sql | model |
| prisma/migrations/20261202150000_rewards_mastery/migration.sql | model |
| prisma/migrations/20261202170000_rewards_keep_history/migration.sql | model |
| prisma/migrations/20261208120000_enrollment_ended/migration.sql | model |
| prisma/migrations/20261208140000_session_wrap_up/migration.sql | model |
| prisma/migrations/20261208160000_plan_item_carry_over/migration.sql | model |
| prisma/migrations/20261208170000_attempt_first_try/migration.sql | model |
| prisma/migrations/20261208180000_session_report/migration.sql | model |
| prisma/migrations/20261209120000_fee_plan_currency_aud/migration.sql | model |
| prisma/migrations/20261209130000_attendance_location/migration.sql | model |
| prisma/migrations/20261209140000_attendance_parent_notice/migration.sql | model |
| prisma/migrations/20261209143000_academic_profile_mastery_rules/migration.sql | model |
| prisma/migrations/20261209150000_skill_map/migration.sql | model |
| prisma/migrations/20261209160000_skill_checks/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261212090000_refund_rejection_reason/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/migrations/20261217090000_notification_user_created_index/migration.sql | model |
| prisma/schema.prisma | model |

## Calls to other groups

- `PATCH /api/academic/help-requests/{dynamic}`
- `POST /api/v1/awards/{dynamic}/redeem`
- `POST /api/v1/homework`
- `POST /api/academic/attendance/bulk`
- `POST /api/academic/sessions/{dynamic}/wrap-up`
- `POST /api/v1/consents`
- `POST /api/v1/marking-queue/claim`
- `GET /api/academic/paper-work/{dynamic}/file`
- `POST /api/v1/marking-queue/flag`
- `POST /api/v1/student-placements/{dynamic}/lesson-completions`
- `PATCH /api/v1/homework/{dynamic}`
- `PATCH /api/academic/paper-work/{dynamic}`
- `PATCH /api/academic/plan-items/{dynamic}`
- `POST /api/academic/paper-work`
- `GET /api/v1/lesson-plans/{dynamic}`
- `POST /api/v1/promotion-tests/{dynamic}/attempts`
- `POST /api/v1/tutor-notes`
- `POST /api/v1/absences`
- `POST /api/users/tour`
- `POST /api/v1/marking-queue/marks`
- `PUT /api/academic/sessions/{dynamic}`
- `POST /api/lesson-builder`
- `PATCH /api/users/me`
- `POST /api/v1/student-placements/bulk`
- `POST /api/v1/assessments`
- `GET /api/v1/assessment-export`
- `POST /api/v1/help-requests`
- `POST /api/v1/skill-checks`
- `PATCH /api/catchups/{dynamic}`
- `POST /api/v1/student-traits`
- `POST /api/v1/tutor-stars`
- `DELETE /api/v1/tutor-notes/{dynamic}`
- `GET /api/v1/tutor-notes/{dynamic}`
- `PATCH /api/v1/tutor-notes/{dynamic}`
- `POST /api/governance/approvals/{dynamic}/approve`
- `POST /api/governance/approvals/{dynamic}/reject`
- `POST /api/tickets`
- `POST /api/academic/sessions/manage`
- `GET /api/v1/supervisor-overview/export`
- `DELETE /api/v1/student-goals/{dynamic}`
- `GET /api/v1/student-goals/{dynamic}`
- `PATCH /api/v1/student-goals/{dynamic}`
- `POST /api/v1/student-goals`
- `POST /api/v1/exercises/{dynamic}/check`
- `POST /api/v1/exercises/{dynamic}/submit`
- `POST /api/v1/exercises/{dynamic}/start`
- `PATCH /api/academic/session-reports/{dynamic}`
- `PATCH /api/v1/award-redemptions/{dynamic}`
- `POST /api/v1/group-goals`

## Gaps

No diagnostics in this group's files or endpoints.

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query dashboard`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PATCH /api/academic/help-requests/{id}` | outbound request | no static caller found → PATCH /api/academic/help-requests/{id} → app/api/academic/help-requests/[id]/route.ts:106 → AuditEvent → HelpRequest → Notification | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/awards/{id}/redeem` | outbound request | no static caller found → POST /api/v1/awards/{id}/redeem → app/api/v1/awards/[id]/redeem/route.ts:20 → AuditEvent → Award → AwardRedemption → Center → GamificationProfile → Notification → User → XPTransaction | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/homework` | outbound request | no static caller found → POST /api/v1/homework → app/api/v1/homework/route.ts:166 → AuditEvent → Center → Exercise → HomeworkAssignment → Notification → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/attendance/bulk` | outbound request | no static caller found → POST /api/academic/attendance/bulk → app/api/academic/attendance/bulk/route.ts:27 → AcademicProfile → AgeAssessmentHistory → AgeLessonCompletion → AttendanceRecord → AuditEvent → BadgeAward → BadgeDefinition → CatchUpPackage → Center → Notification → Session → SessionOutcome → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/{sessionId}/wrap-up` | outbound request | no static caller found → POST /api/academic/sessions/{sessionId}/wrap-up → app/api/academic/sessions/[sessionId]/wrap-up/route.ts:71 → AcademicProfile → AgeAssessmentHistory → AgeAssessmentLesson → AgeLessonCompletion → AttendanceRecord → AuditEvent → BadgeAward → BadgeDefinition → CatchUpPackage → Center → Notification → PlatformSetting → Session → SessionOutcome → SessionPlanItem → SessionReport → StudentAgeAssessment → StudentSessionEnrollment → TutorStar → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/consents` | outbound request | no static caller found → POST /api/v1/consents → app/api/v1/consents/route.ts:41 → AuditEvent → Center → GuardianConsent → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/marking-queue/claim` | outbound request | no static caller found → POST /api/v1/marking-queue/claim → app/api/v1/marking-queue/claim/route.ts:20 → AgeLessonCompletion → AgePromotionAttempt → AuditEvent → HomeworkAssignment → PaperWork → User → WorkMark | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/paper-work/{id}/file` | outbound request | no static caller found → GET /api/academic/paper-work/{id}/file → app/api/academic/paper-work/[id]/file/route.ts:12 → PaperWork | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/marking-queue/flag` | outbound request | no static caller found → POST /api/v1/marking-queue/flag → app/api/v1/marking-queue/flag/route.ts:19 → AgeLessonCompletion → AuditEvent → HomeworkAssignment → PaperWork → User → WorkMark | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-placements/{id}/lesson-completions` | outbound request | no static caller found → POST /api/v1/student-placements/{id}/lesson-completions → app/api/v1/student-placements/[id]/lesson-completions/route.ts:121 → AcademicProfile → AgeAssessmentHistory → AgeAssessmentLesson → AgeLessonCompletion → AgePromotionTest → AttendanceRecord → AuditEvent → BadgeAward → BadgeDefinition → CatchUpPackage → Center → GamificationProfile → Notification → PlatformSetting → Session → SessionOutcome → StudentAgeAssessment → User → WorkMark → XPTransaction | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/homework/{id}` | outbound request | no static caller found → PATCH /api/v1/homework/{id} → app/api/v1/homework/[id]/route.ts:133 → AuditEvent → GamificationProfile → HomeworkAssignment → User → WorkMark → XPTransaction | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/paper-work/{id}` | outbound request | no static caller found → PATCH /api/academic/paper-work/{id} → app/api/academic/paper-work/[id]/route.ts:18 → ActivityLog → AuditEvent → PaperWork → StudentSessionEnrollment → User → WorkMark | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/plan-items/{id}` | outbound request | no static caller found → PATCH /api/academic/plan-items/{id} → app/api/academic/plan-items/[id]/route.ts:26 → ActivityLog → AuditEvent → ExerciseAttempt → SessionPlanItem → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/paper-work` | outbound request | no static caller found → POST /api/academic/paper-work → app/api/academic/paper-work/route.ts:32 → ActivityLog → AuditEvent → GuardianConsent → PaperWork → SessionPlanItem → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/lesson-plans/{lessonId}` | outbound request | no static caller found → GET /api/v1/lesson-plans/{lessonId} → app/api/v1/lesson-plans/[lessonId]/route.ts:17 → AgeAssessmentLesson | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/promotion-tests/{id}/attempts` | outbound request | no static caller found → POST /api/v1/promotion-tests/{id}/attempts → app/api/v1/promotion-tests/[id]/attempts/route.ts:236 → AgeAssessmentHistory → AgeAssessmentLesson → AgePromotionAttempt → AgePromotionTest → AssessmentAge → AuditEvent → Center → GamificationProfile → Notification → StudentAgeAssessment → User → XPTransaction | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/tutor-notes` | outbound request | no static caller found → POST /api/v1/tutor-notes → app/api/v1/tutor-notes/route.ts:150 → ActivityLog → AuditEvent → Center → Course → StudentSessionEnrollment → TutorNote → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/absences` | outbound request | no static caller found → POST /api/v1/absences → app/api/v1/absences/route.ts:50 → AttendanceRecord → AuditEvent → CatchUpPackage → Center → Notification → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/users/tour` | outbound request | no static caller found → POST /api/users/tour → app/api/users/tour/route.ts:14 → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/marking-queue/marks` | outbound request | no static caller found → POST /api/v1/marking-queue/marks → app/api/v1/marking-queue/marks/route.ts:19 → AcademicProfile → ActivityLog → AgeAssessmentHistory → AgeAssessmentLesson → AgeLessonCompletion → AgePromotionAttempt → AssessmentAge → AttendanceRecord → AuditEvent → BadgeAward → BadgeDefinition → CatchUpPackage → Center → GamificationProfile → HomeworkAssignment → Notification → PaperWork → SessionOutcome → StudentAgeAssessment → StudentSessionEnrollment → User → WorkMark → XPTransaction | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/sessions/{sessionId}` | outbound request | no static caller found → PUT /api/academic/sessions/{sessionId} → app/api/academic/sessions/[sessionId]/route.ts:167 → AttendanceRecord → AuditEvent → CatchUpPackage → Center → HelpRequest → Notification → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `POST /api/lesson-builder` | outbound request | no static caller found → POST /api/lesson-builder → app/api/lesson-builder/route.ts:26 → AuditEvent → Course → Lesson → LessonPlan → Module | the client and handler locations, then each store boundary | exact |
| `PATCH /api/users/me` | outbound request | no static caller found → PATCH /api/users/me → app/api/users/me/route.ts:47 → Center → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-placements/bulk` | outbound request | no static caller found → POST /api/v1/student-placements/bulk → app/api/v1/student-placements/bulk/route.ts:30 → AgeAssessmentHistory → AssessmentAge → AuditEvent → Center → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/assessments` | outbound request | no static caller found → POST /api/v1/assessments → app/api/v1/assessments/route.ts:14 → AcademicProfileLog → AuditEvent → Center → Course → SubjectAssessment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/assessment-export` | outbound request | app/dashboard/supervisor/assessment-kpis/page.tsx:98 → GET /api/v1/assessment-export → app/api/v1/assessment-export/route.ts:13 → AuditEvent → Center → StudentAgeAssessment | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/help-requests` | outbound request | no static caller found → POST /api/v1/help-requests → no handler found | route registration and HTTP method | unresolved |
| `POST /api/v1/skill-checks` | outbound request | no static caller found → POST /api/v1/skill-checks → app/api/v1/skill-checks/route.ts:22 → AgeAssessmentHistory → AssessmentAge → AuditEvent → SkillCheckResult → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/catchups/{id}` | outbound request | no static caller found → PATCH /api/catchups/{id} → app/api/catchups/[id]/route.ts:18 → AcademicProfile → AgeAssessmentHistory → AgeLessonCompletion → AttendanceRecord → AuditEvent → BadgeAward → BadgeDefinition → CatchUpPackage → Center → Notification → SessionOutcome → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-traits` | outbound request | no static caller found → POST /api/v1/student-traits → app/api/v1/student-traits/route.ts:14 → AuditEvent → Center → Course → StudentStrengthWeakness → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/tutor-stars` | outbound request | no static caller found → POST /api/v1/tutor-stars → app/api/v1/tutor-stars/route.ts:27 → AuditEvent → Center → GamificationProfile → TutorStar → User → XPTransaction | the client and handler locations, then each store boundary | exact |
| `DELETE /api/v1/tutor-notes/{id}` | outbound request | no static caller found → DELETE /api/v1/tutor-notes/{id} → app/api/v1/tutor-notes/[id]/route.ts:163 → AuditEvent → TutorNote → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/tutor-notes/{id}` | outbound request | no static caller found → GET /api/v1/tutor-notes/{id} → app/api/v1/tutor-notes/[id]/route.ts:22 → Center → TutorNote → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/tutor-notes/{id}` | outbound request | no static caller found → PATCH /api/v1/tutor-notes/{id} → app/api/v1/tutor-notes/[id]/route.ts:125 → AuditEvent → TutorNote → User | the client and handler locations, then each store boundary | exact |
| `POST /api/governance/approvals/{id}/approve` | outbound request | no static caller found → POST /api/governance/approvals/{id}/approve → app/api/governance/approvals/[id]/approve/route.ts:27 → AgeAssessmentLesson → ApprovalRequest → AuditEvent → Exercise → Invoice → Notification → Refund → SessionPlanItem → StudentAccount → User | the client and handler locations, then each store boundary | exact |
| `POST /api/governance/approvals/{id}/reject` | outbound request | no static caller found → POST /api/governance/approvals/{id}/reject → app/api/governance/approvals/[id]/reject/route.ts:26 → ApprovalRequest → AuditEvent → Notification → Refund | the client and handler locations, then each store boundary | exact |
| `POST /api/tickets` | outbound request | no static caller found → POST /api/tickets → app/api/tickets/route.ts:148 → AuditEvent → Center → Notification → SLAConfig → StudentSessionEnrollment → Ticket → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/manage` | outbound request | no static caller found → POST /api/academic/sessions/manage → app/api/academic/sessions/manage/route.ts:37 → AgeAssessmentLesson → AuditEvent → Center → ClassCohort → Session → SessionPlanItem → StudentAgeAssessment → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/supervisor-overview/export` | outbound request | no static caller found → GET /api/v1/supervisor-overview/export → app/api/v1/supervisor-overview/export/route.ts:12 → AgeLessonCompletion → AgePromotionTest → AttendanceRecord → CatchUpPackage → Center → HomeworkAssignment → Invoice → PaperWork → Payment → Refund → Session → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `DELETE /api/v1/student-goals/{id}` | outbound request | no static caller found → DELETE /api/v1/student-goals/{id} → app/api/v1/student-goals/[id]/route.ts:149 → AuditEvent → Center → StudentGoal → User | the client and handler locations, then each store boundary | exact |
| `GET /api/v1/student-goals/{id}` | outbound request | no static caller found → GET /api/v1/student-goals/{id} → app/api/v1/student-goals/[id]/route.ts:23 → Center → StudentGoal → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/student-goals/{id}` | outbound request | no static caller found → PATCH /api/v1/student-goals/{id} → app/api/v1/student-goals/[id]/route.ts:63 → AuditEvent → Center → GamificationProfile → StudentGoal → User → XPTransaction | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/student-goals` | outbound request | no static caller found → POST /api/v1/student-goals → app/api/v1/student-goals/route.ts:109 → AuditEvent → Center → StudentGoal → User | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/exercises/{id}/check` | outbound request | no static caller found → POST /api/v1/exercises/{id}/check → app/api/v1/exercises/[id]/check/route.ts:26 → ExerciseAttempt | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/exercises/{id}/submit` | outbound request | no static caller found → POST /api/v1/exercises/{id}/submit → app/api/v1/exercises/[id]/submit/route.ts:18 → ActivityLog → ExerciseAttempt → HomeworkAssignment → HomeworkExercise → SessionPlanItem → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/exercises/{id}/start` | outbound request | no static caller found → POST /api/v1/exercises/{id}/start → app/api/v1/exercises/[id]/start/route.ts:15 → ActivityLog → Exercise → ExerciseAttempt → HomeworkAssignment → SessionPlanItem → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/session-reports/{id}` | outbound request | no static caller found → PATCH /api/academic/session-reports/{id} → app/api/academic/session-reports/[id]/route.ts:23 → AuditEvent → Center → Notification → SessionReport | the client and handler locations, then each store boundary | exact |
| `PATCH /api/v1/award-redemptions/{id}` | outbound request | no static caller found → PATCH /api/v1/award-redemptions/{id} → app/api/v1/award-redemptions/[id]/route.ts:55 → AuditEvent → Award → AwardRedemption → Center → GamificationProfile → Notification → XPTransaction | the client and handler locations, then each store boundary | exact |
| `POST /api/v1/group-goals` | outbound request | no static caller found → POST /api/v1/group-goals → app/api/v1/group-goals/route.ts:26 → AuditEvent → Center → ClassCohort → GroupGoal → Notification → User | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
