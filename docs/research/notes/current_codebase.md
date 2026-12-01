# Current Codebase Capabilities (AetherLearn LMS, /home/gagneet/lms)

Method: read `prisma/schema.prisma` (2,550 lines, all models/enums), listed every `page.tsx` and API `route.ts`, then grepped `app/`, `components/`, `lib/` for `prisma.<model>.` calls to tell models that are **wired up** apart from ones that are **schema-only**. Citations are repo-relative file paths. Survey date: 2026-12-01, against a working tree with many uncommitted changes (see `git status`), so some features may be mid-development. Docs under `docs/gap-analysis/` are dated Feb 2026 and are treated as possibly stale.

Code-usage count for models (number of files in app/lib/components calling the model). These counts are referenced below:
- **Zero code usage (schema-only):** PhysicalWorkUpload, AssessmentReview, ContentAssignment, WhiteboardState, ActivityLog, BadgeDefinition — `prisma/schema.prisma`; grep over `app lib components`
- **Used in one file only:** SessionAttendance (user export only), SessionTemplate, ClassScheduleRule, SessionPresenceLog, ChatMessage, LeaderboardOptIn, Streak, AssessmentRubric, LessonPlan, VideoRecording, SLAConfig, Progress

---

## 1. In-session workflow (live dashboard, multi-student, help requests, presence, video, Teams/Zoom, mode)

### Takeaway
Mostly built. There is a live tutor dashboard that handles several students per session, each on their own content, with help requests, notes, homework and next-content. Presence/active-time tracking exists server-side, but no client was found that sends heartbeats. Daily.co video is integrated. Teams/Zoom only work as manually pasted links. Physical, online and hybrid modes are modelled and editable.

### Cited Findings
- `Session` has `sessionMode` (enum `SessionMode`: ONLINE / PHYSICAL / HYBRID), `meetingLink` (manual link for ONLINE), `physicalLocation` (free text), `provider` (enum `SessionProvider`: TEAMS / ZOOM / CHIME / OTHER), deprecated `providerMeetingId`/`joinUrl`, plus `videoProvider` (DAILY/JITSI/CUSTOM/NONE), `videoRoomId`, `videoRoomUrl`, and `timezone` defaulting to "Australia/Sydney". The comment says sessions "support multiple students working on different courses/levels at the same time with the same tutor" — [prisma/schema.prisma](prisma/schema.prisma) (model Session)
- Session mode and meeting link can be changed through an API and are shown to tutors, students and parents — [app/api/academic/sessions/[sessionId]/mode/route.ts](app/api/academic/sessions/[sessionId]/mode/route.ts), [app/api/academic/sessions/manage/route.ts](app/api/academic/sessions/manage/route.ts), [app/dashboard/student/sessions/page.tsx](app/dashboard/student/sessions/page.tsx), [app/dashboard/parent/ParentDashboardClient.tsx](app/dashboard/parent/ParentDashboardClient.tsx)
- Teams/Zoom: no Microsoft Graph or Zoom SDK/API dependency or code was found. The only handling is the `provider` enum plus a manual `meetingLink`/`joinUrl` — [package.json](package.json); grep for meetingLink usage
- `StudentSessionEnrollment` (unique per session+student) carries per-student `courseId`, `lessonId`, `exerciseContent` JSON, `assessmentData` JSON, `notes`, and time fields `joinedAt`, `leftAt`, `activeMs`, `lastActiveAt` — [prisma/schema.prisma](prisma/schema.prisma)
- Live dashboard (453 lines) calls `/api/v1/help-requests/{id}`, `/api/v1/students/{id}/next-content`, `/api/v1/homework`, `/api/v1/tutor-notes` and `/api/sessions/{id}`, shows `activeMs` per student and a WAITING_HELP status — [app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx](app/dashboard/tutor/sessions/[id]/live/LiveSessionDashboard.tsx). Supporting components: HelpRequestPanel, SessionActionBar, SessionHeader, StudentDetailSidebar, StudentGridView — [components/dashboard/tutor/session/](components/dashboard/tutor/session/); [components/session/MultiStudentSessionPage.tsx](components/session/MultiStudentSessionPage.tsx)
- `HelpRequest` has priority (LOW–URGENT), status PENDING → ACKNOWLEDGED → IN_PROGRESS → RESOLVED / CANCELLED, `exerciseId`, `responseText`, `slaDueAt`. Two API sets exist: [app/api/v1/help-requests/](app/api/v1/help-requests/route.ts) and [app/api/academic/help-requests/](app/api/academic/help-requests/route.ts). Students raise requests at [app/dashboard/student/help/](app/dashboard/student/help) (per CLAUDE.md)
- `StudentSessionActivity` (NOT_STARTED / WORKING / WAITING_HELP / COMPLETED / IDLE, progressPct) is written by exercise start/submit — [app/api/v1/exercises/[id]/start/route.ts](app/api/v1/exercises/[id]/start/route.ts), [app/api/v1/exercises/[id]/submit/route.ts](app/api/v1/exercises/[id]/submit/route.ts)
- Presence API accepts JOIN / LEAVE / HEARTBEAT / DISCONNECT / RECONNECT. It writes `SessionPresenceLog` and adds the gap between heartbeats to `activeMs` only when the gap is under 120 s — [app/api/academic/sessions/presence/route.ts](app/api/academic/sessions/presence/route.ts) (lines 60–76)
- A grep for "sessions/presence" and "HEARTBEAT" across `app/` and `components/` found no client-side caller — [grep result; only the route file matches](app/api/academic/sessions/presence/route.ts)
- Daily.co: `VideoService` creates rooms (cloud recording optional, expiry set to session end or 24 h) and meeting tokens (default 1 h), and needs `DAILY_API_KEY` — [lib/video-service.ts](lib/video-service.ts); deps `@daily-co/daily-js`, `@daily-co/daily-react` — [package.json](package.json). Routes: [app/api/sessions/[id]/video/create](app/api/sessions/[id]/video/create/route.ts), [token](app/api/sessions/[id]/video/token/route.ts), [recording](app/api/sessions/[id]/video/recording/route.ts). Tutor video page: [app/dashboard/tutor/sessions/[id]/video/page.tsx](app/dashboard/tutor/sessions/[id]/video/page.tsx); grid: [components/video/MultiStudentVideoGrid.tsx](components/video/MultiStudentVideoGrid.tsx). `VideoParticipant` has join/leave/durationMs and A/V/screen-share flags
- In-session chat: `ChatMessage` is tied to a session (`sessionId` required, types STUDENT_TO_TUTOR / TUTOR_TO_STUDENT / STUDENT_TO_STUDENT / SYSTEM). The only reader is the student chat history page — [app/dashboard/student/chat/page.tsx](app/dashboard/student/chat/page.tsx)
- `WhiteboardState` (per session/student/exercise) and `ActivityLog` have no code usage — [prisma/schema.prisma](prisma/schema.prisma)

### Inferences
- Because no client sends heartbeats, `StudentSessionEnrollment.activeMs` probably stays at 0 in production unless something outside `app/`/`components/` posts them. Treat student active-time tracking as partial.
- Whiteboard and fine-grained activity logging are schema-only.
- Teams/Zoom handling amounts to storing a link: no automatic meeting creation, attendance import or recording import.

### Gaps
- No student-side Daily.co join page was confirmed (the token route exists; the only video page found is under `/dashboard/tutor`). How students join video needs checking in the browser.
- It was not verified whether HYBRID mode changes any UI behaviour beyond the label and location/link fields.

---

## 2. Attendance and check-in

### Takeaway
Partial. Tutors mark attendance per session (singly or in bulk) using PENDING/PRESENT/ABSENT/LATE/EXCUSED/CANCELLED. Marking a student ABSENT automatically creates a catch-up package. There is no kiosk or self check-in, no parent sign-in/out, and no make-up session booking.

### Cited Findings
- `AttendanceRecord` (unique per session+student) has status enum `AttendanceStatus` {PENDING, PRESENT, ABSENT, LATE, EXCUSED, CANCELLED}, `markedAt`, `markedById`, `notes`, and a 1:1 link to `CatchUpPackage` — [prisma/schema.prisma](prisma/schema.prisma)
- Marking endpoints: [app/api/attendance/route.ts](app/api/attendance/route.ts), [app/api/academic/attendance/bulk/route.ts](app/api/academic/attendance/bulk/route.ts), [app/api/academic/sessions/[sessionId]/attendance/route.ts](app/api/academic/sessions/[sessionId]/attendance/route.ts). Tutor UI: [app/dashboard/tutor/attendance/[sessionId]/](app/dashboard/tutor/attendance/[sessionId]/page.tsx)
- `ensureCatchUpForAbsence()` creates a catch-up idempotently, only for ABSENT records, due in 7 days (`CATCHUP_DUE_DAYS = 7`) with a 48 h SLA. All three attendance routes call it — [lib/catchups.ts](lib/catchups.ts)
- `CatchUpPackage` has status (PENDING / IN_PROGRESS / COMPLETED / OVERDUE), `dueDate`, `slaDueAt`, and `resources` JSON ({type, url, title, duration}). Pages: [app/dashboard/student/catchups/](app/dashboard/student/catchups/page.tsx), [app/dashboard/tutor/catchups/](app/dashboard/tutor/catchups/page.tsx), APIs [app/api/catchups/](app/api/catchups/route.ts), [app/api/academic/catchups/](app/api/academic/catchups/route.ts)
- A separate legacy `SessionAttendance` model (joinedAt / leftAt / attended) is used only in user export — [app/api/admin/transfer-user/export/route.ts](app/api/admin/transfer-user/export/route.ts)
- Searching for "kiosk", "check-in" and "sign-out" in `app lib components` found nothing — grep result

### Inferences
- A catch-up is a self-study resource pack, not a rescheduled make-up session or a make-up credit.
- There are two attendance models (AttendanceRecord and SessionAttendance) plus presence logs, and they are not reconciled.

### Gaps
- No parent sign-in/out, pickup authorisation, kiosk/QR check-in, or late-arrival timestamps (LATE is a status only, with no arrival time).
- No evidence of an automated job that moves catch-ups to OVERDUE, though `slaDueAt` exists "for escalation jobs".

---

## 3. Time recording (student active time, tutor hours, billable minutes, links to invoicing or pay)

### Takeaway
Weak. Several time fields exist (activeMs, Progress.timeSpent, ExerciseAttempt.timeSpent, VideoParticipant.durationMs, AgeLessonCompletion.timeSpentMinutes), but nothing turns sessions or attendance into invoice lines or tutor pay. There are no timesheets.

### Cited Findings
- Time fields: `StudentSessionEnrollment.activeMs`, `Progress.timeSpent` (minutes), `ExerciseAttempt.timeSpent` (seconds) and `questionTimes`, `VideoParticipant.durationMs`, `AgeLessonCompletion.timeSpentMinutes`, `Session.duration` — [prisma/schema.prisma](prisma/schema.prisma)
- Tutor pay exists only as `FinancialTransaction.type = TUTOR_PAYMENT`, a free-standing ledger row used in reports — [app/api/financial/reports/route.ts](app/api/financial/reports/route.ts), [app/dashboard/supervisor/page.tsx](app/dashboard/supervisor/page.tsx)
- `/dashboard/supervisor/tutor-payments` redirects to `/dashboard/supervisor`, so the page does not exist — [next.config.ts](next.config.ts)
- `ApprovalType` includes PAYROLL_EXCEPTION and TUTOR_OVERRIDE, but there is no payroll model — [prisma/schema.prisma](prisma/schema.prisma)
- Invoices link to a `FeePlan` and free-form `InvoiceLine`s, with no relation to Session or AttendanceRecord — [prisma/schema.prisma](prisma/schema.prisma) (Invoice, InvoiceLine)

### Inferences
- Pay-per-session or pay-per-attended-minute billing and tutor hourly pay would need new models (timesheet, rate card, session-to-invoice-line link).

### Gaps
- No tutor clock-in/out, timesheet approval or payroll export (e.g. STP/Xero) was found.

---

## 4. Scheduling (cohorts, rules, templates, rooms, terms)

### Takeaway
Partial. Class cohorts and weekly schedule rules exist, and the rules generate sessions in the correct timezone. Session templates are only displayed. There is no room model, no term or school-holiday calendar, and no conflict detection beyond skipping duplicate start times.

### Cited Findings
- `ClassCohort` (subject string plus `Subject` enum, gradeMin/gradeMax, maxCapacity, currentEnrollment, teacher) and `ClassMembership` (ACTIVE / DROPPED / COMPLETED) — [prisma/schema.prisma](prisma/schema.prisma). APIs: [app/api/academic/classes/](app/api/academic/classes/route.ts), [app/api/classes/](app/api/classes/route.ts), [app/api/cohorts/](app/api/cohorts/route.ts). Admin UI: [app/admin/classes/](app/admin/classes/page.tsx)
- `ClassScheduleRule` (WEEKLY or NONE, daysOfWeek Int[], startTime HH:mm, durationMin, timezone, start/end dates). `generateSessionsFromRule` walks calendar days in the rule's timezone, generates up to the end date (or 12 weeks, capped at 365 iterations), skips start times that already exist, and defaults every new session to `sessionMode: "PHYSICAL"`, `provider: "OTHER"` — [app/api/academic/classes/[id]/schedule/route.ts](app/api/academic/classes/[id]/schedule/route.ts) (lines 171–238); UI [app/admin/classes/[id]/schedule/ScheduleRuleForm.tsx](app/admin/classes/[id]/schedule/ScheduleRuleForm.tsx)
- `SessionTemplate` (tutor, dayOfWeek, HH:mm times, sessionMode, maxCapacity) is used only on [app/dashboard/tutor/resources/templates/page.tsx](app/dashboard/tutor/resources/templates/page.tsx)
- `Center.timezone` defaults to "Australia/Sydney" — [prisma/schema.prisma](prisma/schema.prisma)
- Rooms: `Session.physicalLocation` is a free-text string and there is no Room model — [prisma/schema.prisma](prisma/schema.prisma)
- Tutor planner and My Day: [app/dashboard/tutor/planner/](app/dashboard/tutor/planner/page.tsx), [app/dashboard/tutor/my-day/](app/dashboard/tutor/my-day/MyDayClient.tsx), [app/api/academic/tutor/my-day/](app/api/academic/tutor/my-day/route.ts)

### Inferences
- Australian school-term handling (4 terms, state-specific holidays, public holidays) is missing. Weekly generation will create sessions during holidays.

### Gaps
- No tutor availability, room booking, capacity enforcement or double-booking checks were found.

---

## 5. Homework, exercises, marking, paper-to-digital

### Takeaway
Largely built for digital work. Students can complete multi-exercise homework in an exercise player. Multiple choice, fill-in-the-blank and numerical items are auto-graded. Tutors have a marking queue covering homework and assessment lessons. Paper-to-digital (PhysicalWorkUpload, QR codes, annotations) is schema-only, and the app has no file upload anywhere.

### Cited Findings
- `ExerciseType`: MULTIPLE_CHOICE, FILL_IN_BLANK, SHORT_ANSWER, LONG_ANSWER, NUMERICAL, MATCHING, WORKSHEET. `Exercise` holds `questions` and `expectedAnswers` JSON, `timeLimit`, `difficulty` and `isAutoGradable` — [prisma/schema.prisma](prisma/schema.prisma)
- `AUTO_GRADABLE_TYPES = ["MULTIPLE_CHOICE", "FILL_IN_BLANK", "NUMERICAL"]`. Fill-in-the-blank uses trim plus lower-case matching with acceptable variants. Numerical uses a tolerance (default 0.01). `publicQuestions()` strips answers before sending questions to the client — [lib/exercises.ts](lib/exercises.ts)
- MATCHING, SHORT_ANSWER, LONG_ANSWER and WORKSHEET are not auto-graded — [lib/exercises.ts](lib/exercises.ts)
- Exercise player: [app/dashboard/student/exercises/[id]/](app/dashboard/student/exercises/[id]/page.tsx), with start and submit APIs under [app/api/v1/exercises/[id]/](app/api/v1/exercises/[id]/route.ts). The homework tracker links to `/dashboard/student/exercises/{id}?homework={hwId}` — [app/dashboard/student/homework/HomeworkTrackerClient.tsx](app/dashboard/student/homework/HomeworkTrackerClient.tsx)
- `HomeworkAssignment` (status NOT_STARTED / IN_PROGRESS / SUBMITTED / GRADED / RETURNED, dueDate, totalScore, feedback, gradedById) and the `HomeworkExercise` junction (order, isCompleted, score). APIs: [app/api/v1/homework/](app/api/v1/homework/route.ts) including batch, [app/api/academic/homework/](app/api/academic/homework/route.ts). Tutor detail page: [app/dashboard/tutor/homework/[id]/](app/dashboard/tutor/homework/[id]/page.tsx)
- The marking queue page queries `homeworkAssignment`, `ageLessonCompletion` and `enrollment` — [app/dashboard/tutor/marking/page.tsx](app/dashboard/tutor/marking/page.tsx), [LessonMarkingQueue.tsx](app/dashboard/tutor/marking/LessonMarkingQueue.tsx), [app/api/v1/lesson-marking-queue/](app/api/v1/lesson-marking-queue/route.ts)
- `PhysicalWorkUpload` (imageUrls, `qrCodeIdentifier` in the format AE-{studentId}-{exerciseId}-{sessionId}, Fabric.js `annotations`) has no code usage. `AssessmentReview` (rubric criteria scoring) also has no code usage. `AssessmentRubric` is only read on [app/dashboard/tutor/resources/assessments/page.tsx](app/dashboard/tutor/resources/assessments/page.tsx)
- No file-upload input, S3/MinIO client or upload dependency was found in `app/`, `components/`, `lib/` or `package.json` — grep result
- Lesson plans (`LessonPlan`, including a MATHEMATICS type with `mathExpressions`) are built via [app/api/lesson-builder/route.ts](app/api/lesson-builder/route.ts) and [lib/lesson-plans.ts](lib/lesson-plans.ts)
- `ContentAssignment` (tutor override of auto-sequencing) has no code usage. Next-content recommendation is served by [app/api/v1/students/[id]/next-content/](app/api/v1/students/[id]/next-content/route.ts)

### Inferences
- Scanning worksheets, photographing handwritten work, tutor annotation and rubric marking all have to be built. The schema already sketches them.
- MATCHING exists as a type but cannot be auto-graded.

### Gaps
- It was not checked whether the exercise player renders every ExerciseType or only the auto-gradable ones.

---

## 6. Assessment and curriculum (age levels, Australian Curriculum v9, NAPLAN, year levels)

### Takeaway
Well built as a proprietary model. Age-based levels run from 5.1 to 18.12, with 25 lessons per level per subject and promotion tests, and each level maps to Foundation–Year 12. The curriculum code field is free text, and its example codes are v8.x style rather than v9. NAPLAN does not appear anywhere.

### Cited Findings
- `AssessmentAge` (ageYear 5–18 × ageMonth 1–12, `displayLabel` "5.1"…"18.12", `australianYear` "Foundation"…"Year 12"). `AgeAssessmentLesson` (subject `TuitionSubject` ENGLISH / MATHEMATICS / SCIENCE / STEM / READING / WRITING, lessonNumber 1–25, `difficultyScore`, `learningObjectives` with Bloom's level, `curriculumCode`, `strandArea`, `exerciseIds`). Lessons can be platform-wide or authored by a centre (a centre's `centreId` lesson supersedes the platform one) — [prisma/schema.prisma](prisma/schema.prisma)
- The `curriculumCode` comment gives examples "ACELA1470", "ACMNA023" (v8.x format; v9 codes look like AC9E…/AC9M…). It is stored as a trimmed free string with no validation — [prisma/schema.prisma](prisma/schema.prisma), [app/api/v1/lessons/[lessonId]/route.ts](app/api/v1/lessons/[lessonId]/route.ts) (lines 47–120)
- `StudentAgeAssessment` gives one placement per student per subject (placementMethod, status, readyForPromotion). Related models: `AgeLessonCompletion` (graded with feedback, optional sessionId), `AgePromotionTest` (passingScore 70, excellenceScore 90, time limit), `AgePromotionAttempt` (outcome PROMOTED / LEVEL_SKIPPED / FAILED / BORDERLINE), and `AgeAssessmentHistory` (audit of level changes) — [prisma/schema.prisma](prisma/schema.prisma)
- APIs: [app/api/v1/assessment-levels/](app/api/v1/assessment-levels/route.ts), [student-placements](app/api/v1/student-placements/route.ts) (including bulk), [promotion-tests](app/api/v1/promotion-tests/route.ts), [assessment-grid](app/api/v1/assessment-grid/route.ts), [assessment-kpis](app/api/v1/assessment-kpis/route.ts), [assessment-export](app/api/v1/assessment-export/route.ts)
- UIs: admin [app/admin/assessments/](app/admin/assessments/page.tsx); tutor [students/[studentId]/assessment](app/dashboard/tutor/students/[studentId]/assessment/page.tsx), its report and [promote](app/dashboard/tutor/students/[studentId]/promote/page.tsx); student [app/dashboard/student/assessment/](app/dashboard/student/assessment/page.tsx), which shows curriculumCode and strand — [LessonDetailClient.tsx](app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/LessonDetailClient.tsx); supervisor assessment-analytics, assessment-kpis, assessment-risk and class-assessment pages under [app/dashboard/supervisor/](app/dashboard/supervisor/page.tsx); parent [app/dashboard/parent/assessment/](app/dashboard/parent/assessment/page.tsx)
- Older parallel structures: `GradeLevel` (Class/Year label), `ContentUnit`, `SubjectAssessment` (readingAge, numeracyAge) and `AcademicProfile` (reading/numeracy age, comprehension index, `subjectLevels` JSON) — [prisma/schema.prisma](prisma/schema.prisma)
- A grep for "NAPLAN" across `app lib components` found no matches — grep result

### Inferences
- There is no structured v9 content-description catalogue (no table of codes, strands, achievement standards), so curriculum mapping and reporting by v9 descriptor is not possible.
- Two level systems (GradeLevel/ContentUnit and AssessmentAge) overlap.

### Gaps
- Whether seed data fills `curriculumCode` with v8 or v9 codes was not checked (see `prisma/seed.ts`).

---

## 7. Parent experience

### Takeaway
Partial. One parent dashboard covers children, schedule, homework, progress, XP and assessments, and there are new payments and tickets pages. Parents have no messaging. Notifications are in-app only, polled every 30 s, and few events create them. There is no email or SMS.

### Cited Findings
- Parent–child link is a single self-relation, `User.parentId`, so each child has at most one parent account — [prisma/schema.prisma](prisma/schema.prisma) (User)
- Parent dashboard: child selector, schedule, academic profile, homework, gamification and session location — [app/dashboard/parent/ParentDashboardClient.tsx](app/dashboard/parent/ParentDashboardClient.tsx) (603 lines), [docs/gap-analysis/implementation-progress.md](docs/gap-analysis/implementation-progress.md). Other pages: [parent/assessment](app/dashboard/parent/assessment/page.tsx), [parent/payments](app/dashboard/parent/payments/page.tsx) (uncommitted), [parent/tickets](app/dashboard/parent/tickets/page.tsx) (uncommitted)
- `/dashboard/parent/messages`, `/progress`, `/sessions`, `/homework` and `/achievements` all redirect to `/dashboard/parent` — [next.config.ts](next.config.ts)
- `TutorNote.visibility` INTERNAL/EXTERNAL lets parents see notes marked EXTERNAL — [prisma/schema.prisma](prisma/schema.prisma), [app/api/v1/tutor-notes/](app/api/v1/tutor-notes/route.ts)
- Notifications poll `/api/notifications` every 30,000 ms, with no websocket or SSE — [components/NotificationProvider.tsx](components/NotificationProvider.tsx). Only promotion-test attempts and lesson completions create notifications (besides the generic API) — [app/api/v1/promotion-tests/[id]/attempts/route.ts](app/api/v1/promotion-tests/[id]/attempts/route.ts), [app/api/v1/student-placements/[id]/lesson-completions/route.ts](app/api/v1/student-placements/[id]/lesson-completions/route.ts), [lib/notifications.ts](lib/notifications.ts)
- No email, SMS or push dependency (nodemailer, resend, sendgrid, twilio) appears in `package.json` — [package.json](package.json)

### Inferences
- Messaging between parents and tutors, absence notification to parents, and progress reports by email or PDF are missing.

### Gaps
- Not checked whether the tutor assessment "report" page can be exported or shared with parents.

---

## 8. Compliance and governance

### Takeaway
Good governance primitives exist: audit events, approval workflow, a 7-role RBAC permission map, centre tenancy, admin login logs and SLA tickets. Australian child-safety and privacy items have nothing in schema or code: consent, WWCC, data retention, incidents, guardian/custody details, medical and emergency contacts.

### Cited Findings
- `AuditEvent` records actor, role, action (CREATE / UPDATE / DELETE / APPROVE / REJECT / ESCALATE), resourceType/Id, before/after JSON, centreId and IP. Helpers are in [lib/audit.ts](lib/audit.ts). Viewer: [app/dashboard/supervisor/governance/audit/](app/dashboard/supervisor/governance/audit/page.tsx) and [app/api/governance/audit/](app/api/governance/audit/route.ts). Three files call `auditEvent` directly — grep
- `ApprovalRequest` types are REFUND, TUTOR_OVERRIDE, PAYROLL_EXCEPTION and FEE_WAIVER, with `expiresAt` for auto-reject. Approve/reject APIs and UI: [app/api/governance/approvals/](app/api/governance/approvals/route.ts), [app/dashboard/supervisor/governance/approvals/page.tsx](app/dashboard/supervisor/governance/approvals/page.tsx)
- `AdminLoginLog` stores IP, country, user agent, CF-Ray and success/failure. Logger: [lib/admin-login-log.ts](lib/admin-login-log.ts); viewer: [app/admin/login-logs/](app/admin/login-logs/page.tsx)
- RBAC permissions cover AUDIT_*, APPROVAL_*, CLASS_*, SESSION_*, ATTENDANCE_*, ASSESSMENT_*, CATCHUP_*, TICKET_*, ASSESSMENT_LEVEL_MANAGE, STUDENT_PLACEMENT_*, LESSON_GRADE, PROMOTION_TEST_*, ASSESSMENT_GRID_VIEW, ASSESSMENT_HISTORY_VIEW and FINANCE_* (fee plan, invoice, payment, refund) — [lib/rbac.ts](lib/rbac.ts) (lines 25–98). The roles are SUPER_ADMIN, CENTER_ADMIN, CENTER_SUPERVISOR, FINANCE_ADMIN, TEACHER, PARENT and STUDENT — [prisma/schema.prisma](prisma/schema.prisma) (enum Role)
- Tenancy helpers (`getCentreIdForQuery`, `validateCentreAccess`, `preventCentreIdInjection`) are in [lib/tenancy.ts](lib/tenancy.ts). Most models carry `centreId`/`centerId`
- Tickets: types IT / INVENTORY / COMPLAINT / MAINTENANCE / GENERAL, priorities, ESCALATED status, internal versus public comments, attachments (URL only), SLA per centre/type/priority via `SLAConfig`, and an escalate API — [prisma/schema.prisma](prisma/schema.prisma), [app/api/tickets/](app/api/tickets/route.ts). UIs for supervisor, tutor and parent
- `User.specialNeeds` JSON and `accessibilitySettings` JSON exist. There are no medical, allergy or emergency-contact fields — [prisma/schema.prisma](prisma/schema.prisma)
- Searching `app lib components` (excluding the marketing/legal pages privacy, terms, gdpr, features) for consent, WWCC, "working with children", retention and incident found no matches. A user transfer export/import exists at [app/api/admin/transfer-user/export](app/api/admin/transfer-user/export/route.ts) and [import](app/api/admin/transfer-user/import/route.ts)
- Video recording uses Daily cloud recording with status DELETED. No consent capture before recording minors was found — [prisma/schema.prisma](prisma/schema.prisma) (VideoRecording), [lib/video-service.ts](lib/video-service.ts)

### Inferences
- Missing for the Australian market: parental consent records (enrolment, photos/recording, data use), WWCC/blue card number with expiry and state for tutors, a child-safe incident/concern register, retention and deletion schedules (APP 11.2), and data-breach (NDB) workflow support.
- The user export could be the starting point for subject-access requests.

### Gaps
- Where the 7 roles map to permissions in detail (lines 96+ of `lib/rbac.ts`) was not fully read.

---

## 9. Finance

### Takeaway
Core accounts receivable is present: fee plans, invoices with line items, recorded payments, and refunds with an approval step. There is no GST logic (only a manually entered tax amount), currency defaults to USD, and there are no payment gateway, credits, vouchers, discounts or session-based billing.

### Cited Findings
- `FeePlan` (amount, `currency` default "USD", frequency ONE_TIME / WEEKLY / MONTHLY / TERM / ANNUAL, applicableCourses/Classes JSON), `StudentAccount` (billed/paid/refunded/balance), `Invoice` (DRAFT / SENT / PARTIAL / PAID / OVERDUE / CANCELLED, `subtotal`, `tax`, `total`), `InvoiceLine`, `Payment` (method CASH / CHECK / BANK_TRANSFER / CARD / OTHER, recorded manually by staff), `Refund` (PENDING / APPROVED / REJECTED / PROCESSED, linked to ApprovalRequest) — [prisma/schema.prisma](prisma/schema.prisma)
- Invoice tax is accepted as an optional body value that must be ≥ 0 and is added to the subtotal. It is not calculated at 10% GST and has no GST flag or ABN — [app/api/finance/invoices/route.ts](app/api/finance/invoices/route.ts) (lines 192–237)
- APIs: [app/api/finance/fee-plans](app/api/finance/fee-plans/route.ts), [invoices](app/api/finance/invoices/route.ts), [payments](app/api/finance/payments/route.ts), [refunds/[id]/approve](app/api/finance/refunds/[id]/approve/route.ts). UIs: [app/dashboard/supervisor/fees/](app/dashboard/supervisor/fees/page.tsx) and its invoice detail page, [transactions](app/dashboard/supervisor/transactions/page.tsx), [financial](app/dashboard/supervisor/financial/page.tsx). Forms: [components/finance/FinanceForms.tsx](components/finance/FinanceForms.tsx)
- A legacy `FinancialTransaction` ledger (STUDENT_FEE, STUDENT_PAYMENT, TUTOR_PAYMENT, OPERATIONAL_COST, REFUND; status as a string) runs alongside the invoice system — [prisma/schema.prisma](prisma/schema.prisma), [app/api/financial/](app/api/financial/reports/route.ts)
- No Stripe or Xero dependency appears in `package.json`. "voucher" and "GST" have no matches in code — [package.json](package.json); grep
- `FEE_WAIVER` exists only as an approval type — [prisma/schema.prisma](prisma/schema.prisma)

### Inferences
- Missing for Australia: GST-compliant tax invoices (ABN, "Tax Invoice" label, GST shown separately), AUD default, online card/direct-debit payment, account credits and make-up credits, sibling discounts, and state voucher schemes.
- Invoices are not generated automatically from enrolment or attendance.

### Gaps
- Not checked whether the parent payments page allows any online payment action. It appears read-only, since only `prisma.user.findMany` was seen.

---

## 10. UX (theme/accessibility, age variants, login, shared devices, offline/PWA, i18n)

### Takeaway
Partial. Users get LIGHT/GRAY/DARK themes plus accessibility modes (dyslexia, focus, calm, high-contrast) and adjustable font size. Age tiers drive some CSS, but the tier is saved in localStorage rather than coming from the user's record. Login is credentials only. There is no PWA/offline support and no i18n framework.

### Cited Findings
- ThemeContext supports `ThemeMode` LIGHT/GRAY/DARK, `AccessibilityMode` default / dyslexia / focus / calm / high-contrast, and `fontSize`. Theme is synced from the user record via [app/api/users/theme](app/api/users/theme/route.ts); age tier is read from and written to `localStorage` — [contexts/ThemeContext.tsx](contexts/ThemeContext.tsx) (lines 7–85)
- `User.ageTier` (TIER1 ages 5–8 with large touch targets, TIER2 ages 9–13, TIER3 ages 14+) and `dateOfBirth`. CSS has `[data-tier="tier1"]` rules — [prisma/schema.prisma](prisma/schema.prisma), [app/globals.css](app/globals.css) (line 82). `ageTier` is referenced only in settings, profile and the `users/me` API, not in student dashboards — grep
- Auth uses NextAuth v5 `Credentials` as the only provider, with no SSO (Microsoft/Google), PIN or picture-password login — [lib/auth.ts](lib/auth.ts) (lines 2–17)
- There is no `manifest` or service worker in `public/` or code, and no next-pwa or serwist dependency — [public/](public), [package.json](package.json)
- `User.languagePreference` defaults to "en", but there is no i18n library (next-intl, i18next) — [prisma/schema.prisma](prisma/schema.prisma), [package.json](package.json)

### Inferences
- Shared in-centre devices (several young students on one tablet) have no fast-switch or PIN login and no automatic logout. Students need an email and password.
- Tier-based UI is mostly CSS hints rather than separate child-friendly layouts.

### Gaps
- Session timeout and idle logout settings in NextAuth config were not checked.

---

## 11. Gamification

### Takeaway
Mostly built. XP with levels, badges, streaks, a leaderboard opt-in, and an award shop where XP is spent and staff fulfil redemptions. BadgeDefinition (rule-based badges) is unused, and the leaderboard has only an opt-in flag. No leaderboard API was found.

### Cited Findings
- `GamificationProfile` (xp, level, streak), `XPTransaction` with an `XPSource` enum (LESSON_COMPLETION, HOMEWORK_ONTIME, SESSION_ATTENDANCE, QUIZ_PERFECT, HELPING_PEER, AWARD_REDEMPTION, EXERCISE_COMPLETE …), `Badge`, `BadgeAward`, `BadgeDefinition` (tiers BRONZE–PLATINUM, criteria JSON), `Streak` (ATTENDANCE / HOMEWORK / READING / LOGIN, freezesAvailable), `LeaderboardOptIn` (default disabled; scope class / centre / global) — [prisma/schema.prisma](prisma/schema.prisma)
- APIs: [app/api/gamification/award-xp](app/api/gamification/award-xp/route.ts), [award-badge](app/api/gamification/award-badge/route.ts), [[userId]](app/api/gamification/[userId]/route.ts). Helpers in [lib/gamification-utils.ts](lib/gamification-utils.ts) and config in [lib/config/gamification.ts](lib/config/gamification.ts). `gamificationProfile` is used in 15 files — grep
- `Streak` is read only on [app/dashboard/student/gamification/page.tsx](app/dashboard/student/gamification/page.tsx). `LeaderboardOptIn` is read only on [app/dashboard/student/achievements/page.tsx](app/dashboard/student/achievements/page.tsx). `BadgeDefinition` has no code usage
- Awards: `Award` (GIFT / STICKER / COURSE_UNLOCK / CUSTOM, xpCost, stock) and `AwardRedemption` (PENDING / FULFILLED / REJECTED) — APIs [app/api/v1/awards/](app/api/v1/awards/route.ts) and [award-redemptions](app/api/v1/award-redemptions/route.ts); student page [app/dashboard/student/awards/](app/dashboard/student/awards/page.tsx). `/admin/awards` redirects to analytics, so there is no admin award catalogue UI — [next.config.ts](next.config.ts)

### Inferences
- Gamification is enough for a pilot. Automated badge rules and a leaderboard view would need building.

### Gaps
- Not verified which events actually award XP automatically (exercise submit, attendance), as opposed to manual award via the API.
