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
      m5["GET /api/academic/centre-settings/mastery-rules"]
      m6["POST /api/academic/sessions/#123;sessionId#125;/reopen"]
      m7["GET /api/academic/centre-settings/gamification"]
      m8["PATCH /api/academic/homework/#123;id#125;"]
      m9["POST /api/academic/sessions/presence"]
      m10["POST /api/academic/help-requests"]
      m11["POST /api/academic/paper-work"]
      m12["POST /api/academic/sessions/#123;sessionId#125;/students/#123;studentId#125;/end"]
      m13["PUT /api/academic/platform-settings/mastery-rules"]
      m14["PUT /api/academic/centre-settings/session-close"]
      m15["GET /api/academic/sessions/#123;sessionId#125;"]
      m16["PUT /api/academic/centre-settings/gamification"]
      m17["GET /api/academic/help-requests/#123;id#125;"]
      m18["PUT /api/academic/centre-settings/privacy"]
      m19["DELETE /api/academic/sessions/#123;sessionId#125;/students/#123;studentId#125;"]
      m20["GET /api/academic/centre-settings/privacy"]
      m21["GET /api/academic/sessions/#123;sessionId#125;/students"]
      m22["POST /api/academic/sessions/manage"]
      m23["PATCH /api/academic/classes/#123;id#125;"]
      m24["DELETE /api/academic/classes/#123;id#125;/members"]
      m25["GET /api/academic/classes"]
      m26["GET /api/academic/platform-settings/session-close"]
      m27["PATCH /api/academic/paper-work/#123;id#125;"]
      m1["… 36 more in the tables below"]
    m29["Code: router"]
      m30["app/api/academic/attendance/bulk/route.ts"]
      m31["app/api/academic/centre-settings/gamification/route.ts"]
      m32["app/api/academic/centre-settings/mastery-rules/route.ts"]
      m33["app/api/academic/centre-settings/payment/route.ts"]
      m34["app/api/academic/centre-settings/privacy/route.ts"]
      m35["app/api/academic/centre-settings/route.ts"]
      m36["app/api/academic/centre-settings/session-close/route.ts"]
      m37["app/api/academic/centre-settings/session-reports/route.ts"]
      m38["app/api/academic/centre-settings/supervisor-money/route.ts"]
      m39["app/api/academic/centre-settings/terms/route.ts"]
      m40["app/api/academic/classes/#91;id#93;/members/route.ts"]
      m41["app/api/academic/classes/#91;id#93;/route.ts"]
      m42["app/api/academic/classes/#91;id#93;/schedule/route.ts"]
      m43["app/api/academic/classes/route.ts"]
      m44["app/api/academic/help-requests/#91;id#93;/route.ts"]
      m45["app/api/academic/help-requests/route.ts"]
      m46["app/api/academic/homework/#91;id#93;/route.ts"]
      m47["app/api/academic/homework/batch/route.ts"]
      m48["app/api/academic/homework/route.ts"]
      m49["app/api/academic/paper-work/#91;id#93;/file/route.ts"]
      m50["app/api/academic/paper-work/#91;id#93;/route.ts"]
      m51["app/api/academic/paper-work/route.ts"]
      m52["app/api/academic/plan-items/#91;id#93;/route.ts"]
      m53["app/api/academic/platform-settings/mastery-rules/route.ts"]
      m54["app/api/academic/platform-settings/session-close/route.ts"]
      m28["… 15 more in the tables below"]
    m56["Code: service"]
      m57["lib/academic/lesson-progress.ts"]
      m58["lib/academic/promotion-readiness-db.ts"]
      m59["lib/academic/route-helpers.ts"]
      m60["lib/academic/tutor-actions.ts"]
      m61["lib/audit.ts"]
      m62["lib/catchups.ts"]
      m63["lib/centre-privacy.ts"]
      m64["lib/centre-scope.ts"]
      m65["lib/gamification-settings.ts"]
      m66["lib/gamification-utils.ts"]
      m67["lib/help-requests-db.ts"]
      m68["lib/marking/ownership-db.ts"]
      m69["lib/marking/tutor-load.ts"]
      m70["lib/notifications-db.ts"]
      m71["lib/rewards/badges.ts"]
      m72["lib/tutor-student-access.ts"]
      m73["lib/tutoring/booking-conflicts.ts"]
      m74["lib/tutoring/carry-over.ts"]
      m75["lib/tutoring/close-settings.ts"]
      m76["lib/tutoring/consent.ts"]
      m77["lib/tutoring/mastery-rules-db.ts"]
      m78["lib/tutoring/outcome-progress.ts"]
      m79["lib/tutoring/session-capacity.ts"]
      m80["lib/tutoring/session-end.ts"]
      m81["lib/tutoring/session-plan.ts"]
      m55["… 3 more in the tables below"]
    m83["Code: model"]
      m84["prisma/migrations/20260412232000_baseline_existing_schema/migration.sql"]
      m85["prisma/migrations/20260412232500_remove_legacy_unmanaged_tables/migration.sql"]
      m86["prisma/migrations/20260413011500_restore_assessment_and_admin_logs/migration.sql"]
      m87["prisma/migrations/20261201020000_centre_curriculum_timezone_decimal_amounts/migr"]
      m88["prisma/migrations/20261201030000_tutoring_group_size/migration.sql"]
      m89["prisma/migrations/20261201040000_work_record/migration.sql"]
      m90["prisma/migrations/20261201050000_session_plan/migration.sql"]
      m91["prisma/migrations/20261201060000_remove_legacy_level_exercises/migration.sql"]
      m92["prisma/migrations/20261201090000_paper_work/migration.sql"]
      m93["prisma/migrations/20261201120000_guardian_consent/migration.sql"]
      m94["prisma/migrations/20261201150000_spelling_age/migration.sql"]
      m95["prisma/migrations/20261202090000_gamification_consolidate/migration.sql"]
      m96["prisma/migrations/20261202120000_assessor_role/migration.sql"]
      m97["prisma/migrations/20261202150000_rewards_mastery/migration.sql"]
      m98["prisma/migrations/20261202170000_rewards_keep_history/migration.sql"]
      m99["prisma/migrations/20261208120000_enrollment_ended/migration.sql"]
      m100["prisma/migrations/20261208140000_session_wrap_up/migration.sql"]
      m101["prisma/migrations/20261208160000_plan_item_carry_over/migration.sql"]
      m102["prisma/migrations/20261208170000_attempt_first_try/migration.sql"]
      m103["prisma/migrations/20261208180000_session_report/migration.sql"]
      m104["prisma/migrations/20261209130000_attendance_location/migration.sql"]
      m105["prisma/migrations/20261209140000_attendance_parent_notice/migration.sql"]
      m106["prisma/migrations/20261209143000_academic_profile_mastery_rules/migration.sql"]
      m107["prisma/migrations/20261209150000_skill_map/migration.sql"]
      m108["prisma/migrations/20261209160000_skill_checks/migration.sql"]
      m82["… 4 more in the tables below"]
    m109["Code: frontend"]
      m110["app/admin/classes/#91;id#93;/edit/EditClassForm.tsx"]
      m111["app/admin/classes/#91;id#93;/edit/StudentManagement.tsx"]
      m112["app/admin/classes/#91;id#93;/schedule/ScheduleRuleForm.tsx"]
      m113["app/admin/classes/create/CreateClassForm.tsx"]
      m114["app/dashboard/tutor/_home/MyDayClient.tsx"]
      m115["app/dashboard/tutor/attendance/#91;sessionId#93;/AttendanceMarkingClient.tsx"]
      m116["app/dashboard/tutor/marking/TutorMarkingQueue.tsx"]
      m117["components/GamificationSettingsForm.tsx"]
      m118["components/PaymentInstructionsForm.tsx"]
      m119["components/PrivacySettingsForm.tsx"]
      m120["components/SchoolTermsForm.tsx"]
      m121["components/SupervisorMoneyForm.tsx"]
      m122["components/help/HelpRequestActions.tsx"]
      m123["components/tutoring/PaperMarkForm.tsx"]
      m124["components/tutoring/PaperUpload.tsx"]
      m125["components/tutoring/PlanEditor.tsx"]
      m126["components/tutoring/PlanSessionForm.tsx"]
      m127["components/tutoring/PresenceReporter.tsx"]
      m128["components/tutoring/ReportReview.tsx"]
      m129["components/tutoring/ResolveSession.tsx"]
      m130["components/tutoring/ReviewReportsForm.tsx"]
      m131["components/tutoring/SessionCloseSettingsForm.tsx"]
      m132["components/tutoring/TutoringSettingsForm.tsx"]
    m134["Stores"]
      m135["AuditEvent (PostgreSQL table)"]
      m136["Center (PostgreSQL table)"]
      m137["User (PostgreSQL table)"]
      m138["HomeworkAssignment (PostgreSQL table)"]
      m139["PlatformSetting (PostgreSQL table)"]
      m140["Session (PostgreSQL table)"]
      m141["StudentSessionEnrollment (PostgreSQL table)"]
      m142["XPTransaction (PostgreSQL table)"]
      m143["GamificationProfile (PostgreSQL table)"]
      m144["WorkMark (PostgreSQL table)"]
      m145["SessionPresenceLog (PostgreSQL table)"]
      m146["Notification (PostgreSQL table)"]
      m147["HelpRequest (PostgreSQL table)"]
      m148["ActivityLog (PostgreSQL table)"]
      m149["SessionPlanItem (PostgreSQL table)"]
      m150["PaperWork (PostgreSQL table)"]
      m151["GuardianConsent (PostgreSQL table)"]
      m152["ClassCohort (PostgreSQL table)"]
      m153["StudentAgeAssessment (PostgreSQL table)"]
      m154["AgeAssessmentLesson (PostgreSQL table)"]
      m155["ClassMembership (PostgreSQL table)"]
      m156["AgeLessonCompletion (PostgreSQL table)"]
      m157["Course (PostgreSQL table)"]
      m158["Lesson (PostgreSQL table)"]
      m159["ClassScheduleRule (PostgreSQL table)"]
      m133["… 11 more in the tables below"]
    m161["Gaps"]
      m162["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/centre-settings/gamification/"]
      m163["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/centre-settings/mastery-rules"]
      m164["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/centre-settings/payment/route"]
      m165["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/centre-settings/privacy/route"]
      m166["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/centre-settings/route.ts"]
      m167["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/centre-settings/session-close"]
      m168["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/centre-settings/supervisor-mo"]
      m169["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/centre-settings/terms/route.t"]
      m170["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/classes/#91;id#93;/schedule/route.t"]
      m171["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/classes/route.ts"]
      m172["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/help-requests/#91;id#93;/route.ts"]
      m173["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/help-requests/route.ts"]
      m174["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/help-requests/route.ts"]
      m175["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/homework/#91;id#93;/route.ts"]
      m176["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/homework/#91;id#93;/route.ts"]
      m177["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/homework/batch/route.ts"]
      m178["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/homework/route.ts"]
      m179["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/homework/route.ts"]
      m180["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/platform-settings/mastery-rul"]
      m181["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/platform-settings/mastery-rul"]
      m182["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/platform-settings/session-clo"]
      m183["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/attendan"]
      m184["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/mode/rou"]
      m185["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/reopen/r"]
      m186["API_HANDLER_WITHOUT_STATIC_CALLER app/api/academic/sessions/#91;sessionId#93;/route.ts"]
      m160["… 8 more in the tables below"]
```

## Endpoints

| Method | Path | Handler | Callers | Stores | Resolution |
|---|---|---|---|---|---|
| PUT | `/api/academic/centre-settings` | app/api/academic/centre-settings/route.ts:39 | components/tutoring/TutoringSettingsForm.tsx:39 | AuditEvent, Center | exact |
| GET | `/api/academic/homework` | app/api/academic/homework/route.ts:18 | none found | HomeworkAssignment, User | exact |
| GET | `/api/academic/centre-settings/mastery-rules` | app/api/academic/centre-settings/mastery-rules/route.ts:23 | none found | Center, PlatformSetting | exact |
| POST | `/api/academic/sessions/{sessionId}/reopen` | app/api/academic/sessions/[sessionId]/reopen/route.ts:24 | none found | AuditEvent, Center, PlatformSetting, Session, StudentSessionEnrollment | exact |
| GET | `/api/academic/centre-settings/gamification` | app/api/academic/centre-settings/gamification/route.ts:22 | none found | Center | exact |
| PATCH | `/api/academic/homework/{id}` | app/api/academic/homework/[id]/route.ts:146 | none found | AuditEvent, GamificationProfile, HomeworkAssignment, User, WorkMark, XPTransaction | exact |
| POST | `/api/academic/sessions/presence` | app/api/academic/sessions/presence/route.ts:20 | components/tutoring/PresenceReporter.tsx:22 | SessionPresenceLog, StudentSessionEnrollment | exact |
| POST | `/api/academic/help-requests` | app/api/academic/help-requests/route.ts:150 | none found | ActivityLog, AuditEvent, HelpRequest, Notification, StudentSessionEnrollment | exact |
| POST | `/api/academic/paper-work` | app/api/academic/paper-work/route.ts:32 | components/tutoring/PaperUpload.tsx:39 | ActivityLog, AuditEvent, GuardianConsent, PaperWork, SessionPlanItem, StudentSessionEnrollment | exact |
| POST | `/api/academic/sessions/{sessionId}/students/{studentId}/end` | app/api/academic/sessions/[sessionId]/students/[studentId]/end/route.ts:20 | none found | AuditEvent, HelpRequest, Notification, Session, StudentSessionEnrollment | exact |
| PUT | `/api/academic/platform-settings/mastery-rules` | app/api/academic/platform-settings/mastery-rules/route.ts:23 | none found | AuditEvent, PlatformSetting | exact |
| PUT | `/api/academic/centre-settings/session-close` | app/api/academic/centre-settings/session-close/route.ts:40 | components/tutoring/SessionCloseSettingsForm.tsx:36, components/tutoring/TutoringSettingsForm.tsx:39 | AuditEvent, Center, PlatformSetting | exact |
| GET | `/api/academic/sessions/{sessionId}` | app/api/academic/sessions/[sessionId]/route.ts:30 | none found | Session, User | exact |
| PUT | `/api/academic/centre-settings/gamification` | app/api/academic/centre-settings/gamification/route.ts:32 | components/GamificationSettingsForm.tsx:25, components/tutoring/TutoringSettingsForm.tsx:39 | AuditEvent, Center | exact |
| GET | `/api/academic/help-requests/{id}` | app/api/academic/help-requests/[id]/route.ts:17 | none found | Center, HelpRequest | exact |
| PUT | `/api/academic/centre-settings/privacy` | app/api/academic/centre-settings/privacy/route.ts:32 | components/PrivacySettingsForm.tsx:22, components/tutoring/TutoringSettingsForm.tsx:39 | AuditEvent, Center | exact |
| DELETE | `/api/academic/sessions/{sessionId}/students/{studentId}` | app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts:187 | none found | AuditEvent, Session, StudentSessionEnrollment | exact |
| GET | `/api/academic/centre-settings/privacy` | app/api/academic/centre-settings/privacy/route.ts:22 | none found | Center | exact |
| GET | `/api/academic/sessions/{sessionId}/students` | app/api/academic/sessions/[sessionId]/students/route.ts:24 | none found | Session, StudentSessionEnrollment | exact |
| POST | `/api/academic/sessions/manage` | app/api/academic/sessions/manage/route.ts:37 | components/tutoring/PlanSessionForm.tsx:129 | AgeAssessmentLesson, AuditEvent, Center, ClassCohort, Session, SessionPlanItem, StudentAgeAssessment, StudentSessionEnrollment, User | exact |
| PATCH | `/api/academic/classes/{id}` | app/api/academic/classes/[id]/route.ts:13 | app/admin/classes/[id]/edit/EditClassForm.tsx:46 | AuditEvent, Center, ClassCohort, User | exact |
| DELETE | `/api/academic/classes/{id}/members` | app/api/academic/classes/[id]/members/route.ts:84 | app/admin/classes/[id]/edit/StudentManagement.tsx:60 | AuditEvent, ClassCohort, ClassMembership | exact |
| GET | `/api/academic/classes` | app/api/academic/classes/route.ts:16 | none found | ClassCohort | exact |
| GET | `/api/academic/platform-settings/session-close` | app/api/academic/platform-settings/session-close/route.ts:15 | none found | PlatformSetting | exact |
| PATCH | `/api/academic/paper-work/{id}` | app/api/academic/paper-work/[id]/route.ts:18 | app/dashboard/tutor/marking/TutorMarkingQueue.tsx:285, components/tutoring/PaperMarkForm.tsx:41 | ActivityLog, AuditEvent, PaperWork, StudentSessionEnrollment, User, WorkMark | exact |
| GET | `/api/academic/centre-settings/session-close` | app/api/academic/centre-settings/session-close/route.ts:32 | none found | Center, PlatformSetting | exact |
| PUT | `/api/academic/centre-settings/session-reports` | app/api/academic/centre-settings/session-reports/route.ts:23 | components/tutoring/ReviewReportsForm.tsx:22, components/tutoring/TutoringSettingsForm.tsx:39 | AuditEvent, Center | exact |
| PUT | `/api/academic/platform-settings/session-close` | app/api/academic/platform-settings/session-close/route.ts:22 | components/tutoring/SessionCloseSettingsForm.tsx:36 | AuditEvent, PlatformSetting | exact |
| GET | `/api/academic/paper-work/{id}/file` | app/api/academic/paper-work/[id]/file/route.ts:12 | app/dashboard/tutor/marking/TutorMarkingQueue.tsx:189, app/dashboard/tutor/marking/TutorMarkingQueue.tsx:195, app/dashboard/tutor/marking/TutorMarkingQueue.tsx:200 | PaperWork | exact |
| GET | `/api/academic/tutor/my-day` | app/api/academic/tutor/my-day/route.ts:15 | app/dashboard/tutor/_home/MyDayClient.tsx:42 | AgeLessonCompletion, Center, HelpRequest, HomeworkAssignment, PaperWork, Session, StudentAgeAssessment, User, WorkMark | exact |
| POST | `/api/academic/classes` | app/api/academic/classes/route.ts:69 | app/admin/classes/create/CreateClassForm.tsx:45 | AuditEvent, Center, ClassCohort, User | exact |
| POST | `/api/academic/sessions/{sessionId}/students` | app/api/academic/sessions/[sessionId]/students/route.ts:116 | none found | AuditEvent, Center, Course, Lesson, Session, StudentSessionEnrollment, User | exact |
| GET | `/api/academic/sessions/by-date` | app/api/academic/sessions/by-date/route.ts:9 | none found | Center, Session | exact |
| POST | `/api/academic/classes/{id}/schedule` | app/api/academic/classes/[id]/schedule/route.ts:74 | app/admin/classes/[id]/schedule/ScheduleRuleForm.tsx:55 | AuditEvent, Center, ClassCohort, ClassMembership, ClassScheduleRule, Session | exact |
| PATCH | `/api/academic/session-reports/{id}` | app/api/academic/session-reports/[id]/route.ts:23 | components/tutoring/ReportReview.tsx:25 | AuditEvent, Center, Notification, SessionReport | exact |
| POST | `/api/academic/sessions/{sessionId}/attendance` | app/api/academic/sessions/[sessionId]/attendance/route.ts:35 | none found | AcademicProfile, AgeAssessmentHistory, AgeLessonCompletion, AttendanceRecord, AuditEvent, BadgeAward, BadgeDefinition, CatchUpPackage, Center, Notification, Session, SessionOutcome, StudentAgeAssessment, User | exact |
| PUT | `/api/academic/sessions/{sessionId}` | app/api/academic/sessions/[sessionId]/route.ts:153 | components/tutoring/ResolveSession.tsx:41, components/tutoring/SessionCloseSettingsForm.tsx:36 | AttendanceRecord, AuditEvent, CatchUpPackage, Center, HelpRequest, Notification, Session, StudentSessionEnrollment | exact |
| GET | `/api/academic/centre-settings/terms` | app/api/academic/centre-settings/terms/route.ts:22 | none found | Center | exact |
| POST | `/api/academic/classes/{id}/members` | app/api/academic/classes/[id]/members/route.ts:12 | app/admin/classes/[id]/edit/StudentManagement.tsx:39 | AuditEvent, ClassCohort, ClassMembership, User | exact |
| PUT | `/api/academic/centre-settings/terms` | app/api/academic/centre-settings/terms/route.ts:34 | components/SchoolTermsForm.tsx:35, components/tutoring/TutoringSettingsForm.tsx:39 | AuditEvent, Center | exact |
| POST | `/api/academic/homework` | app/api/academic/homework/route.ts:158 | none found | AuditEvent, Course, Exercise, HomeworkAssignment, StudentSessionEnrollment, User | exact |
| POST | `/api/academic/homework/batch` | app/api/academic/homework/batch/route.ts:24 | none found | AuditEvent, Course, Exercise, HomeworkAssignment, StudentSessionEnrollment, User | exact |
| GET | `/api/academic/homework/{id}` | app/api/academic/homework/[id]/route.ts:21 | none found | HomeworkAssignment, User | exact |
| PATCH | `/api/academic/sessions/{sessionId}/mode` | app/api/academic/sessions/[sessionId]/mode/route.ts:38 | none found | AuditEvent, Center, Session | exact |
| PUT | `/api/academic/students/{studentId}/mastery-rules` | app/api/academic/students/[studentId]/mastery-rules/route.ts:52 | components/tutoring/SessionCloseSettingsForm.tsx:36 | AcademicProfile, AuditEvent, Center, PlatformSetting, User | exact |
| GET | `/api/academic/classes/{id}/schedule` | app/api/academic/classes/[id]/schedule/route.ts:30 | none found | ClassCohort, ClassScheduleRule | exact |
| PUT | `/api/academic/centre-settings/mastery-rules` | app/api/academic/centre-settings/mastery-rules/route.ts:31 | components/tutoring/TutoringSettingsForm.tsx:39 | AuditEvent, Center, PlatformSetting | exact |
| GET | `/api/academic/centre-settings` | app/api/academic/centre-settings/route.ts:29 | none found | Center | exact |
| POST | `/api/academic/sessions/{sessionId}/visits` | app/api/academic/sessions/[sessionId]/visits/route.ts:16 | none found | ActivityLog, AuditEvent, Session, StudentSessionEnrollment | exact |
| PUT | `/api/academic/centre-settings/supervisor-money` | app/api/academic/centre-settings/supervisor-money/route.ts:32 | components/SupervisorMoneyForm.tsx:21, components/tutoring/TutoringSettingsForm.tsx:39 | AuditEvent, Center | exact |
| PATCH | `/api/academic/plan-items/{id}` | app/api/academic/plan-items/[id]/route.ts:26 | components/tutoring/PlanEditor.tsx:52 | ActivityLog, AuditEvent, ExerciseAttempt, SessionPlanItem, StudentSessionEnrollment | exact |
| GET | `/api/academic/students/{studentId}/mastery-rules` | app/api/academic/students/[studentId]/mastery-rules/route.ts:44 | none found | AcademicProfile, Center, PlatformSetting, User | exact |
| POST | `/api/academic/sessions/{sessionId}/wrap-up` | app/api/academic/sessions/[sessionId]/wrap-up/route.ts:71 | app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx:102 | AcademicProfile, AgeAssessmentHistory, AgeAssessmentLesson, AgeLessonCompletion, AttendanceRecord, AuditEvent, BadgeAward, BadgeDefinition, CatchUpPackage, Center, Notification, PlatformSetting, Session, SessionOutcome, SessionPlanItem, SessionReport, StudentAgeAssessment, StudentSessionEnrollment, TutorStar, User | exact |
| PATCH | `/api/academic/help-requests/{id}` | app/api/academic/help-requests/[id]/route.ts:112 | components/help/HelpRequestActions.tsx:40 | AuditEvent, HelpRequest, Notification | exact |
| POST | `/api/academic/attendance/bulk` | app/api/academic/attendance/bulk/route.ts:26 | app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx:90 | AcademicProfile, AgeAssessmentHistory, AgeLessonCompletion, AttendanceRecord, AuditEvent, BadgeAward, BadgeDefinition, CatchUpPackage, Center, Notification, Session, SessionOutcome, StudentAgeAssessment, User | exact |
| GET | `/api/academic/centre-settings/payment` | app/api/academic/centre-settings/payment/route.ts:22 | none found | Center | exact |
| GET | `/api/academic/centre-settings/supervisor-money` | app/api/academic/centre-settings/supervisor-money/route.ts:22 | none found | Center | exact |
| GET | `/api/academic/platform-settings/mastery-rules` | app/api/academic/platform-settings/mastery-rules/route.ts:16 | none found | PlatformSetting | exact |
| GET | `/api/academic/help-requests` | app/api/academic/help-requests/route.ts:24 | none found | Center, HelpRequest, User | exact |
| PATCH | `/api/academic/sessions/{sessionId}/students/{studentId}` | app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts:11 | none found | AuditEvent, Course, Lesson, Session, StudentSessionEnrollment | exact |
| PUT | `/api/academic/centre-settings/payment` | app/api/academic/centre-settings/payment/route.ts:30 | components/PaymentInstructionsForm.tsx:30, components/tutoring/TutoringSettingsForm.tsx:39 | AuditEvent, Center | exact |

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
| app/api/academic/centre-settings/gamification/route.ts | router |
| app/api/academic/centre-settings/mastery-rules/route.ts | router |
| app/api/academic/centre-settings/payment/route.ts | router |
| app/api/academic/centre-settings/privacy/route.ts | router |
| app/api/academic/centre-settings/route.ts | router |
| app/api/academic/centre-settings/session-close/route.ts | router |
| app/api/academic/centre-settings/session-reports/route.ts | router |
| app/api/academic/centre-settings/supervisor-money/route.ts | router |
| app/api/academic/centre-settings/terms/route.ts | router |
| app/api/academic/classes/[id]/members/route.ts | router |
| app/api/academic/classes/[id]/route.ts | router |
| app/api/academic/classes/[id]/schedule/route.ts | router |
| app/api/academic/classes/route.ts | router |
| app/api/academic/help-requests/[id]/route.ts | router |
| app/api/academic/help-requests/route.ts | router |
| app/api/academic/homework/[id]/route.ts | router |
| app/api/academic/homework/batch/route.ts | router |
| app/api/academic/homework/route.ts | router |
| app/api/academic/paper-work/[id]/file/route.ts | router |
| app/api/academic/paper-work/[id]/route.ts | router |
| app/api/academic/paper-work/route.ts | router |
| app/api/academic/plan-items/[id]/route.ts | router |
| app/api/academic/platform-settings/mastery-rules/route.ts | router |
| app/api/academic/platform-settings/session-close/route.ts | router |
| app/api/academic/session-reports/[id]/route.ts | router |
| app/api/academic/sessions/[sessionId]/attendance/route.ts | router |
| app/api/academic/sessions/[sessionId]/mode/route.ts | router |
| app/api/academic/sessions/[sessionId]/reopen/route.ts | router |
| app/api/academic/sessions/[sessionId]/route.ts | router |
| app/api/academic/sessions/[sessionId]/students/[studentId]/end/route.ts | router |
| app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts | router |
| app/api/academic/sessions/[sessionId]/students/route.ts | router |
| app/api/academic/sessions/[sessionId]/visits/route.ts | router |
| app/api/academic/sessions/[sessionId]/wrap-up/route.ts | router |
| app/api/academic/sessions/by-date/route.ts | router |
| app/api/academic/sessions/manage/route.ts | router |
| app/api/academic/sessions/presence/route.ts | router |
| app/api/academic/students/[studentId]/mastery-rules/route.ts | router |
| app/api/academic/tutor/my-day/route.ts | router |
| app/dashboard/tutor/_home/MyDayClient.tsx | frontend |
| app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx | frontend |
| app/dashboard/tutor/marking/TutorMarkingQueue.tsx | frontend |
| components/GamificationSettingsForm.tsx | frontend |
| components/PaymentInstructionsForm.tsx | frontend |
| components/PrivacySettingsForm.tsx | frontend |
| components/SchoolTermsForm.tsx | frontend |
| components/SupervisorMoneyForm.tsx | frontend |
| components/help/HelpRequestActions.tsx | frontend |
| components/tutoring/PaperMarkForm.tsx | frontend |
| components/tutoring/PaperUpload.tsx | frontend |
| components/tutoring/PlanEditor.tsx | frontend |
| components/tutoring/PlanSessionForm.tsx | frontend |
| components/tutoring/PresenceReporter.tsx | frontend |
| components/tutoring/ReportReview.tsx | frontend |
| components/tutoring/ResolveSession.tsx | frontend |
| components/tutoring/ReviewReportsForm.tsx | frontend |
| components/tutoring/SessionCloseSettingsForm.tsx | frontend |
| components/tutoring/TutoringSettingsForm.tsx | frontend |
| lib/academic/lesson-progress.ts | service |
| lib/academic/promotion-readiness-db.ts | service |
| lib/academic/route-helpers.ts | service |
| lib/academic/tutor-actions.ts | service |
| lib/audit.ts | service |
| lib/catchups.ts | service |
| lib/centre-privacy.ts | service |
| lib/centre-scope.ts | service |
| lib/gamification-settings.ts | service |
| lib/gamification-utils.ts | service |
| lib/help-requests-db.ts | service |
| lib/marking/ownership-db.ts | service |
| lib/marking/tutor-load.ts | service |
| lib/notifications-db.ts | service |
| lib/rewards/badges.ts | service |
| lib/tutor-student-access.ts | service |
| lib/tutoring/booking-conflicts.ts | service |
| lib/tutoring/carry-over.ts | service |
| lib/tutoring/close-settings.ts | service |
| lib/tutoring/consent.ts | service |
| lib/tutoring/mastery-rules-db.ts | service |
| lib/tutoring/outcome-progress.ts | service |
| lib/tutoring/session-capacity.ts | service |
| lib/tutoring/session-end.ts | service |
| lib/tutoring/session-plan.ts | service |
| lib/tutoring/session-report-db.ts | service |
| lib/tutoring/work-record.ts | service |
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
| prisma/migrations/20261209130000_attendance_location/migration.sql | model |
| prisma/migrations/20261209140000_attendance_parent_notice/migration.sql | model |
| prisma/migrations/20261209143000_academic_profile_mastery_rules/migration.sql | model |
| prisma/migrations/20261209150000_skill_map/migration.sql | model |
| prisma/migrations/20261209160000_skill_checks/migration.sql | model |
| prisma/migrations/20261210100000_people_management/migration.sql | model |
| prisma/migrations/20261214090000_forgot_password/migration.sql | model |
| prisma/migrations/20261216090000_notification_settled_at/migration.sql | model |
| prisma/schema.prisma | model |

## Gaps

| Code | Severity | Evidence | Message |
|---|---|---|---|
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/centre-settings/gamification/route.ts | No static frontend caller was found for GET /api/academic/centre-settings/gamification. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/centre-settings/mastery-rules/route.ts | No static frontend caller was found for GET /api/academic/centre-settings/mastery-rules. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/centre-settings/payment/route.ts | No static frontend caller was found for GET /api/academic/centre-settings/payment. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/centre-settings/privacy/route.ts | No static frontend caller was found for GET /api/academic/centre-settings/privacy. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/centre-settings/route.ts | No static frontend caller was found for GET /api/academic/centre-settings. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/centre-settings/session-close/route.ts | No static frontend caller was found for GET /api/academic/centre-settings/session-close. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/centre-settings/supervisor-money/route.ts | No static frontend caller was found for GET /api/academic/centre-settings/supervisor-money. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/centre-settings/terms/route.ts | No static frontend caller was found for GET /api/academic/centre-settings/terms. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/classes/[id]/schedule/route.ts | No static frontend caller was found for GET /api/academic/classes/{dynamic}/schedule. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/classes/route.ts | No static frontend caller was found for GET /api/academic/classes. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/help-requests/[id]/route.ts | No static frontend caller was found for GET /api/academic/help-requests/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/help-requests/route.ts | No static frontend caller was found for GET /api/academic/help-requests. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/help-requests/route.ts | No static frontend caller was found for POST /api/academic/help-requests. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/homework/[id]/route.ts | No static frontend caller was found for GET /api/academic/homework/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/homework/[id]/route.ts | No static frontend caller was found for PATCH /api/academic/homework/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/homework/batch/route.ts | No static frontend caller was found for POST /api/academic/homework/batch. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/homework/route.ts | No static frontend caller was found for GET /api/academic/homework. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/homework/route.ts | No static frontend caller was found for POST /api/academic/homework. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/platform-settings/mastery-rules/route.ts | No static frontend caller was found for GET /api/academic/platform-settings/mastery-rules. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/platform-settings/mastery-rules/route.ts | No static frontend caller was found for PUT /api/academic/platform-settings/mastery-rules. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/platform-settings/session-close/route.ts | No static frontend caller was found for GET /api/academic/platform-settings/session-close. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/attendance/route.ts | No static frontend caller was found for POST /api/academic/sessions/{dynamic}/attendance. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/mode/route.ts | No static frontend caller was found for PATCH /api/academic/sessions/{dynamic}/mode. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/reopen/route.ts | No static frontend caller was found for POST /api/academic/sessions/{dynamic}/reopen. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/route.ts | No static frontend caller was found for GET /api/academic/sessions/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/students/[studentId]/end/route.ts | No static frontend caller was found for POST /api/academic/sessions/{dynamic}/students/{dynamic}/end. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts | No static frontend caller was found for DELETE /api/academic/sessions/{dynamic}/students/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts | No static frontend caller was found for PATCH /api/academic/sessions/{dynamic}/students/{dynamic}. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/students/route.ts | No static frontend caller was found for GET /api/academic/sessions/{dynamic}/students. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/students/route.ts | No static frontend caller was found for POST /api/academic/sessions/{dynamic}/students. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/[sessionId]/visits/route.ts | No static frontend caller was found for POST /api/academic/sessions/{dynamic}/visits. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/sessions/by-date/route.ts | No static frontend caller was found for GET /api/academic/sessions/by-date. |
| API_HANDLER_WITHOUT_STATIC_CALLER | info | app/api/academic/students/[studentId]/mastery-rules/route.ts | No static frontend caller was found for GET /api/academic/students/{dynamic}/mastery-rules. |

## Debugging plan

These are static trace candidates. Repository Lens adds no logger, span, dependency or build hook to the application.

Start with `repolens analyze --query academic`. If you add runtime telemetry, carry one trace or request id across the client, handler and store boundaries; record route templates, status, duration and error class, and exclude bodies, authorization headers, cookies and secrets.

| Request | Direction | Static chain | First check | Resolution |
|---|---|---|---|---|
| `PUT /api/academic/centre-settings` | feature endpoint | components/tutoring/TutoringSettingsForm.tsx:39 → PUT /api/academic/centre-settings → app/api/academic/centre-settings/route.ts:39 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/homework` | feature endpoint | no static caller found → GET /api/academic/homework → app/api/academic/homework/route.ts:18 → HomeworkAssignment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/centre-settings/mastery-rules` | feature endpoint | no static caller found → GET /api/academic/centre-settings/mastery-rules → app/api/academic/centre-settings/mastery-rules/route.ts:23 → Center → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/{sessionId}/reopen` | feature endpoint | no static caller found → POST /api/academic/sessions/{sessionId}/reopen → app/api/academic/sessions/[sessionId]/reopen/route.ts:24 → AuditEvent → Center → PlatformSetting → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/centre-settings/gamification` | feature endpoint | no static caller found → GET /api/academic/centre-settings/gamification → app/api/academic/centre-settings/gamification/route.ts:22 → Center | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/homework/{id}` | feature endpoint | no static caller found → PATCH /api/academic/homework/{id} → app/api/academic/homework/[id]/route.ts:146 → AuditEvent → GamificationProfile → HomeworkAssignment → User → WorkMark → XPTransaction | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/presence` | feature endpoint | components/tutoring/PresenceReporter.tsx:22 → POST /api/academic/sessions/presence → app/api/academic/sessions/presence/route.ts:20 → SessionPresenceLog → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/help-requests` | feature endpoint | no static caller found → POST /api/academic/help-requests → app/api/academic/help-requests/route.ts:150 → ActivityLog → AuditEvent → HelpRequest → Notification → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/paper-work` | feature endpoint | components/tutoring/PaperUpload.tsx:39 → POST /api/academic/paper-work → app/api/academic/paper-work/route.ts:32 → ActivityLog → AuditEvent → GuardianConsent → PaperWork → SessionPlanItem → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/{sessionId}/students/{studentId}/end` | feature endpoint | no static caller found → POST /api/academic/sessions/{sessionId}/students/{studentId}/end → app/api/academic/sessions/[sessionId]/students/[studentId]/end/route.ts:20 → AuditEvent → HelpRequest → Notification → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/platform-settings/mastery-rules` | feature endpoint | no static caller found → PUT /api/academic/platform-settings/mastery-rules → app/api/academic/platform-settings/mastery-rules/route.ts:23 → AuditEvent → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/session-close` | feature endpoint | components/tutoring/SessionCloseSettingsForm.tsx:36 → components/tutoring/TutoringSettingsForm.tsx:39 → PUT /api/academic/centre-settings/session-close → app/api/academic/centre-settings/session-close/route.ts:40 → AuditEvent → Center → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/sessions/{sessionId}` | feature endpoint | no static caller found → GET /api/academic/sessions/{sessionId} → app/api/academic/sessions/[sessionId]/route.ts:30 → Session → User | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/gamification` | feature endpoint | components/GamificationSettingsForm.tsx:25 → components/tutoring/TutoringSettingsForm.tsx:39 → PUT /api/academic/centre-settings/gamification → app/api/academic/centre-settings/gamification/route.ts:32 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/help-requests/{id}` | feature endpoint | no static caller found → GET /api/academic/help-requests/{id} → app/api/academic/help-requests/[id]/route.ts:17 → Center → HelpRequest | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/privacy` | feature endpoint | components/PrivacySettingsForm.tsx:22 → components/tutoring/TutoringSettingsForm.tsx:39 → PUT /api/academic/centre-settings/privacy → app/api/academic/centre-settings/privacy/route.ts:32 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `DELETE /api/academic/sessions/{sessionId}/students/{studentId}` | feature endpoint | no static caller found → DELETE /api/academic/sessions/{sessionId}/students/{studentId} → app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts:187 → AuditEvent → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/centre-settings/privacy` | feature endpoint | no static caller found → GET /api/academic/centre-settings/privacy → app/api/academic/centre-settings/privacy/route.ts:22 → Center | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/sessions/{sessionId}/students` | feature endpoint | no static caller found → GET /api/academic/sessions/{sessionId}/students → app/api/academic/sessions/[sessionId]/students/route.ts:24 → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/manage` | feature endpoint | components/tutoring/PlanSessionForm.tsx:129 → POST /api/academic/sessions/manage → app/api/academic/sessions/manage/route.ts:37 → AgeAssessmentLesson → AuditEvent → Center → ClassCohort → Session → SessionPlanItem → StudentAgeAssessment → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/classes/{id}` | feature endpoint | app/admin/classes/[id]/edit/EditClassForm.tsx:46 → PATCH /api/academic/classes/{id} → app/api/academic/classes/[id]/route.ts:13 → AuditEvent → Center → ClassCohort → User | the client and handler locations, then each store boundary | exact |
| `DELETE /api/academic/classes/{id}/members` | feature endpoint | app/admin/classes/[id]/edit/StudentManagement.tsx:60 → DELETE /api/academic/classes/{id}/members → app/api/academic/classes/[id]/members/route.ts:84 → AuditEvent → ClassCohort → ClassMembership | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/classes` | feature endpoint | no static caller found → GET /api/academic/classes → app/api/academic/classes/route.ts:16 → ClassCohort | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/platform-settings/session-close` | feature endpoint | no static caller found → GET /api/academic/platform-settings/session-close → app/api/academic/platform-settings/session-close/route.ts:15 → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/paper-work/{id}` | feature endpoint | app/dashboard/tutor/marking/TutorMarkingQueue.tsx:285 → components/tutoring/PaperMarkForm.tsx:41 → PATCH /api/academic/paper-work/{id} → app/api/academic/paper-work/[id]/route.ts:18 → ActivityLog → AuditEvent → PaperWork → StudentSessionEnrollment → User → WorkMark | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/centre-settings/session-close` | feature endpoint | no static caller found → GET /api/academic/centre-settings/session-close → app/api/academic/centre-settings/session-close/route.ts:32 → Center → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/session-reports` | feature endpoint | components/tutoring/ReviewReportsForm.tsx:22 → components/tutoring/TutoringSettingsForm.tsx:39 → PUT /api/academic/centre-settings/session-reports → app/api/academic/centre-settings/session-reports/route.ts:23 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/platform-settings/session-close` | feature endpoint | components/tutoring/SessionCloseSettingsForm.tsx:36 → PUT /api/academic/platform-settings/session-close → app/api/academic/platform-settings/session-close/route.ts:22 → AuditEvent → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/paper-work/{id}/file` | feature endpoint | app/dashboard/tutor/marking/TutorMarkingQueue.tsx:189 → app/dashboard/tutor/marking/TutorMarkingQueue.tsx:195 → app/dashboard/tutor/marking/TutorMarkingQueue.tsx:200 → GET /api/academic/paper-work/{id}/file → app/api/academic/paper-work/[id]/file/route.ts:12 → PaperWork | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/tutor/my-day` | feature endpoint | app/dashboard/tutor/_home/MyDayClient.tsx:42 → GET /api/academic/tutor/my-day → app/api/academic/tutor/my-day/route.ts:15 → AgeLessonCompletion → Center → HelpRequest → HomeworkAssignment → PaperWork → Session → StudentAgeAssessment → User → WorkMark | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes` | feature endpoint | app/admin/classes/create/CreateClassForm.tsx:45 → POST /api/academic/classes → app/api/academic/classes/route.ts:69 → AuditEvent → Center → ClassCohort → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/{sessionId}/students` | feature endpoint | no static caller found → POST /api/academic/sessions/{sessionId}/students → app/api/academic/sessions/[sessionId]/students/route.ts:116 → AuditEvent → Center → Course → Lesson → Session → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/sessions/by-date` | feature endpoint | no static caller found → GET /api/academic/sessions/by-date → app/api/academic/sessions/by-date/route.ts:9 → Center → Session | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes/{id}/schedule` | feature endpoint | app/admin/classes/[id]/schedule/ScheduleRuleForm.tsx:55 → POST /api/academic/classes/{id}/schedule → app/api/academic/classes/[id]/schedule/route.ts:74 → AuditEvent → Center → ClassCohort → ClassMembership → ClassScheduleRule → Session | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/session-reports/{id}` | feature endpoint | components/tutoring/ReportReview.tsx:25 → PATCH /api/academic/session-reports/{id} → app/api/academic/session-reports/[id]/route.ts:23 → AuditEvent → Center → Notification → SessionReport | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/{sessionId}/attendance` | feature endpoint | no static caller found → POST /api/academic/sessions/{sessionId}/attendance → app/api/academic/sessions/[sessionId]/attendance/route.ts:35 → AcademicProfile → AgeAssessmentHistory → AgeLessonCompletion → AttendanceRecord → AuditEvent → BadgeAward → BadgeDefinition → CatchUpPackage → Center → Notification → Session → SessionOutcome → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/sessions/{sessionId}` | feature endpoint | components/tutoring/ResolveSession.tsx:41 → components/tutoring/SessionCloseSettingsForm.tsx:36 → PUT /api/academic/sessions/{sessionId} → app/api/academic/sessions/[sessionId]/route.ts:153 → AttendanceRecord → AuditEvent → CatchUpPackage → Center → HelpRequest → Notification → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/centre-settings/terms` | feature endpoint | no static caller found → GET /api/academic/centre-settings/terms → app/api/academic/centre-settings/terms/route.ts:22 → Center | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/classes/{id}/members` | feature endpoint | app/admin/classes/[id]/edit/StudentManagement.tsx:39 → POST /api/academic/classes/{id}/members → app/api/academic/classes/[id]/members/route.ts:12 → AuditEvent → ClassCohort → ClassMembership → User | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/terms` | feature endpoint | components/SchoolTermsForm.tsx:35 → components/tutoring/TutoringSettingsForm.tsx:39 → PUT /api/academic/centre-settings/terms → app/api/academic/centre-settings/terms/route.ts:34 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/homework` | feature endpoint | no static caller found → POST /api/academic/homework → app/api/academic/homework/route.ts:158 → AuditEvent → Course → Exercise → HomeworkAssignment → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/homework/batch` | feature endpoint | no static caller found → POST /api/academic/homework/batch → app/api/academic/homework/batch/route.ts:24 → AuditEvent → Course → Exercise → HomeworkAssignment → StudentSessionEnrollment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/homework/{id}` | feature endpoint | no static caller found → GET /api/academic/homework/{id} → app/api/academic/homework/[id]/route.ts:21 → HomeworkAssignment → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/sessions/{sessionId}/mode` | feature endpoint | no static caller found → PATCH /api/academic/sessions/{sessionId}/mode → app/api/academic/sessions/[sessionId]/mode/route.ts:38 → AuditEvent → Center → Session | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/students/{studentId}/mastery-rules` | feature endpoint | components/tutoring/SessionCloseSettingsForm.tsx:36 → PUT /api/academic/students/{studentId}/mastery-rules → app/api/academic/students/[studentId]/mastery-rules/route.ts:52 → AcademicProfile → AuditEvent → Center → PlatformSetting → User | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/classes/{id}/schedule` | feature endpoint | no static caller found → GET /api/academic/classes/{id}/schedule → app/api/academic/classes/[id]/schedule/route.ts:30 → ClassCohort → ClassScheduleRule | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/mastery-rules` | feature endpoint | components/tutoring/TutoringSettingsForm.tsx:39 → PUT /api/academic/centre-settings/mastery-rules → app/api/academic/centre-settings/mastery-rules/route.ts:31 → AuditEvent → Center → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/centre-settings` | feature endpoint | no static caller found → GET /api/academic/centre-settings → app/api/academic/centre-settings/route.ts:29 → Center | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/{sessionId}/visits` | feature endpoint | no static caller found → POST /api/academic/sessions/{sessionId}/visits → app/api/academic/sessions/[sessionId]/visits/route.ts:16 → ActivityLog → AuditEvent → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/supervisor-money` | feature endpoint | components/SupervisorMoneyForm.tsx:21 → components/tutoring/TutoringSettingsForm.tsx:39 → PUT /api/academic/centre-settings/supervisor-money → app/api/academic/centre-settings/supervisor-money/route.ts:32 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/plan-items/{id}` | feature endpoint | components/tutoring/PlanEditor.tsx:52 → PATCH /api/academic/plan-items/{id} → app/api/academic/plan-items/[id]/route.ts:26 → ActivityLog → AuditEvent → ExerciseAttempt → SessionPlanItem → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/students/{studentId}/mastery-rules` | feature endpoint | no static caller found → GET /api/academic/students/{studentId}/mastery-rules → app/api/academic/students/[studentId]/mastery-rules/route.ts:44 → AcademicProfile → Center → PlatformSetting → User | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/sessions/{sessionId}/wrap-up` | feature endpoint | app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx:102 → POST /api/academic/sessions/{sessionId}/wrap-up → app/api/academic/sessions/[sessionId]/wrap-up/route.ts:71 → AcademicProfile → AgeAssessmentHistory → AgeAssessmentLesson → AgeLessonCompletion → AttendanceRecord → AuditEvent → BadgeAward → BadgeDefinition → CatchUpPackage → Center → Notification → PlatformSetting → Session → SessionOutcome → SessionPlanItem → SessionReport → StudentAgeAssessment → StudentSessionEnrollment → TutorStar → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/help-requests/{id}` | feature endpoint | components/help/HelpRequestActions.tsx:40 → PATCH /api/academic/help-requests/{id} → app/api/academic/help-requests/[id]/route.ts:112 → AuditEvent → HelpRequest → Notification | the client and handler locations, then each store boundary | exact |
| `POST /api/academic/attendance/bulk` | feature endpoint | app/dashboard/tutor/attendance/[sessionId]/AttendanceMarkingClient.tsx:90 → POST /api/academic/attendance/bulk → app/api/academic/attendance/bulk/route.ts:26 → AcademicProfile → AgeAssessmentHistory → AgeLessonCompletion → AttendanceRecord → AuditEvent → BadgeAward → BadgeDefinition → CatchUpPackage → Center → Notification → Session → SessionOutcome → StudentAgeAssessment → User | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/centre-settings/payment` | feature endpoint | no static caller found → GET /api/academic/centre-settings/payment → app/api/academic/centre-settings/payment/route.ts:22 → Center | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/centre-settings/supervisor-money` | feature endpoint | no static caller found → GET /api/academic/centre-settings/supervisor-money → app/api/academic/centre-settings/supervisor-money/route.ts:22 → Center | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/platform-settings/mastery-rules` | feature endpoint | no static caller found → GET /api/academic/platform-settings/mastery-rules → app/api/academic/platform-settings/mastery-rules/route.ts:16 → PlatformSetting | the client and handler locations, then each store boundary | exact |
| `GET /api/academic/help-requests` | feature endpoint | no static caller found → GET /api/academic/help-requests → app/api/academic/help-requests/route.ts:24 → Center → HelpRequest → User | the client and handler locations, then each store boundary | exact |
| `PATCH /api/academic/sessions/{sessionId}/students/{studentId}` | feature endpoint | no static caller found → PATCH /api/academic/sessions/{sessionId}/students/{studentId} → app/api/academic/sessions/[sessionId]/students/[studentId]/route.ts:11 → AuditEvent → Course → Lesson → Session → StudentSessionEnrollment | the client and handler locations, then each store boundary | exact |
| `PUT /api/academic/centre-settings/payment` | feature endpoint | components/PaymentInstructionsForm.tsx:30 → components/tutoring/TutoringSettingsForm.tsx:39 → PUT /api/academic/centre-settings/payment → app/api/academic/centre-settings/payment/route.ts:30 → AuditEvent → Center | the client and handler locations, then each store boundary | exact |

## Not known from the source

- Business purpose and rules: the source shows what the code touches, not why.
- Authorization: middleware, guards and server-action checks are not modelled.
- Request and response shapes the source does not declare as models.
- Runtime behaviour: which branches run, feature flags, environment configuration.
