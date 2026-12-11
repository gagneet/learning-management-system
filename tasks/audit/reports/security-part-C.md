# Security audit, part C: v1 student/curriculum/marking/rewards routes, academic classes/homework/settings/paper, gamification, tickets, notifications, users, lesson-builder

Code reading at master (v2.8.0). One SELECT was run against the DB to confirm data shape (noted under C-H1).

## High

### C-H1. Students and parents can read every lesson plan, including the practice answers and the tutor support note
- **Where:**
  - `app/api/v1/lessons/[lessonId]/route.ts:183-205` (GET): the only check is "signed in"; it returns the full `AgeAssessmentLesson` row.
  - `app/api/v1/assessment-levels/[id]/route.ts:11-60` (GET): includes `lessons` (every column) for the whole level.
  - `app/api/v1/assessment-levels/[id]/lessons/route.ts:32-90` (GET): `findMany` with no `select`, for the whole level (all subjects unless `?subject=`).
- **Evidence:** the lesson plan is stored in `contentData.lessonPlan`. Platform rows get it from the seed (`prisma/seed-curriculum.ts:56`, `withPlan`); centre copies get it from `copyContentData` (`lib/curriculum/centre-lessons.ts:37-41`). The plan holds `answer` on every practice item and worked example (`lib/curriculum/lesson-plan.ts:14-31`). A SELECT on production found 84 platform lessons with `contentData ? 'lessonPlan'`. The code itself says the plan must not reach these users:
  - `lesson-plans/[lessonId]/route.ts:12` keeps `PLAN_READERS` to staff only ("the plan holds answers, so students, parents and finance never get it").
  - `student-lessons/[lessonId]` sends students `studentView(plan)`, which strips the answers and the support note.

  None of the three routes above applies either rule.
- **Why it matters:** this is a staff-only answer key reaching the wrong roles. Any signed-in student can call `/api/v1/assessment-levels/<levelId>/lessons` and get every plan for the level, with answers. That makes the "Try one" check and practice items meaningless, and goes against the house rule that answer keys never reach students.
- **Smallest fix:**
  - Students, parents and finance: drop `contentData` (or run it through `studentView`) in all three GETs. Simplest is `select`/`omit: { contentData: true }`, or a role gate like `PLAN_READERS`.
  - Staff don't need `contentData` here either: `lesson-plans/[lessonId]` already serves the plan to them.

## Medium

### C-M1. Level test (promotion test) can be brute-forced: per-question right/wrong feedback, unlimited immediate retries, student may self-submit
- **Where:** `app/api/v1/promotion-tests/[id]/attempts/route.ts`
  - :236-248: `STUDENT` may POST its own attempt.
  - :60-100: `autoGrade` stores `{ questionId, answer, isCorrect, marksAwarded }`.
  - :560-569: `stripAnswerKey` only removes `correctAnswer`, so `isCorrect` stays.
  - GET :140-176 returns the same answers to a student or parent.
- **Evidence:** there is no attempt count, cooldown or "attempt in progress" check. `AgePromotionTest` has no max-attempts field (`prisma/schema.prisma` around :2270). A FAILED attempt leaves the placement `readyForPromotion` true, so the student can resubmit at once. Each response says which answers were right. Multiple-choice Level Tests (`lib/curriculum/papers.ts`) converge to a pass within a few calls. The only UI caller is the tutor's `PromoteStudentClient.tsx`, so student self-submission isn't needed by any screen.
- **Why it matters:**
  - Promotion moves the placement and pays XP.
  - It notifies the family (`ASSESSMENT_PROMOTED`).
  - It is the academic decision parents see.
  - Students can game it from the browser console.
- **Smallest fix:**
  - Remove `STUDENT` from the submitters (the tutor submits on the student's behalf), or
  - strip `isCorrect`/`marksAwarded` for non-staff in `stripAnswerKey`, and refuse a new attempt while the last one for the placement is newer than N hours.

### C-M2. A student can knock a marked (mastered) level lesson back to SUBMITTED, which also re-notifies the tutor
- **Where:** `app/api/v1/student-placements/[id]/lesson-completions/route.ts:190-215` and :282-318.
- **Evidence:**
  - `STUDENT_STATUSES = ["IN_PROGRESS", "SUBMITTED"]`.
  - The upsert writes `status` with no check on the current status, so a `MARKED` or `COMPLETED` row becomes `SUBMITTED` (or `IN_PROGRESS`). The old `score` stays.
  - `isMastered` needs a done status (`lib/academic/promotion-readiness.ts:26-27`), so the next `refreshLessonProgress` drops the lesson from `lessonsCompleted`. It can also clear `readyForPromotion`.
  - Each SUBMITTED sends `ASSESSMENT_LESSON_SUBMITTED` to the placing tutor (:366-382), with no dedupe.
- **Why it matters:**
  - Marked work is lost.
  - Promotion readiness regresses.
  - The tutor's marking queue fills again.
  - The tutor can be flooded with notifications.
- **Smallest fix:** for students, make the write conditional: `updateMany({ where: { ..., status: { in: ["NOT_STARTED","IN_PROGRESS","NEEDS_REVISION"] } } })`, or refuse when the existing row is MARKED or COMPLETED. Only notify when the status actually changes to SUBMITTED.

### C-M3. Exercise start/submit write into a session after it has ended for the student
- **Where:** `app/api/v1/exercises/[id]/start/route.ts:66-74` and :127-133; `app/api/v1/exercises/[id]/submit/route.ts:127-141`.
- **Evidence:**
  - `start` checks only that `sessionEnrollmentId` belongs to the caller. It never checks `endedAt` or the session status.
  - `submit` uses the attempt's stored enrolment and still calls `recordWork(EXERCISE_SUBMIT)` and flips plan items to DONE.
  - The other student write routes refuse with `ENDED_FOR_STUDENT`: `paper-work/route.ts:60`, `plan-items/[id]/route.ts:75`, `help-requests/route.ts:234` and `student-lessons` via `studentCanWork`. CLAUDE.md says student write routes ask `studentCanWork()`.
- **Why it matters:** after "End session for this student" or the wrap-up, the student can still change the session's work record and plan-item states. That includes a wrapped-up plan, which is supposed to be locked (WF-3d), and the report the tutor already wrote.
- **Smallest fix:**
  - In `start`: select `endedAt` and `session { status, endTime }` with the enrolment and refuse `!studentCanWork(...)` with 409 `ENDED_FOR_STUDENT`.
  - In `submit`: still save the attempt, but skip `recordWork` and the plan-item update when the enrolment can no longer work.

## Low

- **C-L1. Promotion test GET strips only `correctAnswer`.** At `promotion-tests/[id]/route.ts:85-92`, a centre-authored test that carries `hint`, `explanation`, `answer`, `correctIndex` etc. leaks those to students. Fix: use `publicQuestions()` from `lib/exercises.ts` (the same `ANSWER_KEY_FIELDS` list).
- **C-L2. Promotion attempt race leaves an orphan PENDING attempt.** At `promotion-tests/[id]/attempts/route.ts:400-412`, the attempt row is created outside the grading transaction. When `AlreadyPromotedError` fires (a concurrent double submit), the PENDING row stays and shows in the marking queue. Fix: create the attempt inside the same `$transaction`.
- **C-L3. Manual XP has no total cap.** At `app/api/gamification/award-xp/route.ts`, each award is capped at `XP_AWARDS.TUTOR_STAR`, but the count is unlimited and there is no daily cap. A tutor can mint spendable prize-shop XP for one student by looping. It is audited. Fix: a per-tutor/student/day cap, the same as tutor stars.
- **C-L4. Tutor notes visibility differs between list and detail.**
  - `GET /api/v1/tutor-notes` refuses `FINANCE_ADMIN` (`tutor-notes/route.ts:52`).
  - `GET /api/v1/tutor-notes/[id]` lets FINANCE_ADMIN (and ASSESSOR) read any INTERNAL note in the centre by id (`[id]/route.ts:96-101`).
  - Fix: refuse FINANCE_ADMIN in the detail GET too.
- **C-L5. Tutor note POST trusts `courseId` from the body** (`tutor-notes/route.ts:214-221`). It isn't checked against the student's centre, and the response `include`s that course's title and slug, a small cross-centre read. `content` has no type or length check. Fix: `findFirst({ id: courseId, centerId: student.centerId })`, and cap `content`.
- **C-L6. Lesson completion grader fields are unvalidated** (`lesson-completions/route.ts:203-206`, :250-262):
  - `score`, `feedback`, `timeSpentMinutes` and `sessionId` go straight into the upsert. A non-number gives a 500, and `score` can exceed `maxScore` (percent over 100).
  - `sessionId` can name another centre's session.
  - Grader status `COMPLETED` skips `markBlock` (only MARKED and NEEDS_REVISION are checked, :238-242) but still counts as done for mastery.
  - Fix: type and range checks; run `markBlock` for COMPLETED too; check that `sessionId` is in the placement's centre.
- **C-L7. Homework PATCH accepts `totalScore` above the max** (`academic/homework/[id]/route.ts`, `totalScore` check :213-221), so a percentage over 100 feeds `homeworkXp`. `feedback` is untyped. Fix: `totalScore <= maxScore`.
- **C-L8. `/api/users/me` PATCH validation gaps** (`app/api/users/me/route.ts:94-101`):
  - `name` has no type or length check.
  - `themePreference`, `languagePreference` and `ageTier` aren't checked against their enums (a 500 instead of a 400).
  - Staff and parents can change their own `dateOfBirth` and `ageTier`.
  - `avatar` allows any external http(s) URL, a tracking pixel shown to staff who view the student.
  - Fix: enum and length checks; restrict `avatar` to site paths or https.
- **C-L9. `assessment-grid` search doesn't use `escapeLike()`** (`app/api/v1/assessment-grid/route.ts:130`, `contains: search`). This breaks the house rule; `%` and `_` act as wildcards. It doesn't cross centres (`centerId` is applied).
- **C-L10. `lesson-builder` POST has no audit log** for creating or updating course modules, lessons and plans (`app/api/lesson-builder/route.ts`, no `audit` import).
- **C-L11. Exercise submit stores unvalidated client JSON** (`exercises/[id]/submit/route.ts:36-37`, :111-121): `answers` and `questionTimes` are stored as sent, and `timeSpent` may be negative. Fix: cap the array length and the per-item shape; `timeSpent >= 0`.
- **C-L12. A super admin's class gets the wrong centre** (`academic/classes/route.ts:129-150`). POST writes `centreId: user.centerId!` (the super admin's home centre) while `teacherId` may be in another centre, so the class lands in the wrong centre. Fix: use `teacher.centerId` for SUPER_ADMIN.
- **C-L13. Assessment CSV export is not audited** (`app/api/v1/assessment-export/route.ts`). It is a bulk PII export (name, email, date of birth for the whole centre). The formula-injection guard is present.
- **C-L14. Student "Try one" reveal is client-driven** (`student-lessons/[lessonId]/route.ts:64-80`). `wrongSoFar` comes from the client, so a student can send a big number and get the worked answer at once. This is low impact because the answer is shown after a few tries by design.

## Checked and fine
- Exercises:
  - GET strips `expectedAnswers` and in-question keys via `publicQuestions` for students and parents.
  - `check` returns only verdict, hint or shown, and validates the attempt owner, `IN_PROGRESS` and the index.
  - `submit` has an atomic `IN_PROGRESS` flip (no double submit).
  - `start` checks that the homework or enrolment is the student's own and includes the exercise.
  - `canUseExercise` limits access to the centre or the platform.
- Homework: GET (student own, parent children, staff centre); POST and batch (student, course, enrolment and exercise all in the student's centre; `preventCentreIdInjection`; audited); PATCH (centre check, `markBlock`, XP idempotent per homework).
- Award redeem: atomic stock decrement and conditional `deductXP` (no double spend), prize-shop switch, centre match, audited. Redemption PATCH: conditional PENDING flip, refund idempotent per redemption, audited.
- Tutor notes: parents and students get EXTERNAL notes for own or children only (list and detail); edit is the author or admin; delete is admin only; the audit never copies the text.
- Marking queue: GET, claim, flag and marks. Centre from the session only, a body `centreId` is refused, a tutor is limited to `tutorMarkSource`, release and moderation are permission-gated, and everything is audited.
- Promotion tests: list is staff-only, detail hides other centres' tests, PATCH uses `canEditCurriculumRow`. Attempts check the placement owner, level and subject, `isEffectiveForCentre`, centre, `readyForPromotion`, and promote conditionally (`AlreadyPromotedError`); XP is idempotent per attempt.
- Placements: GET and PATCH are centre-checked, students see their own, parents their children. A level change resets readiness. Staff may override `readyForPromotion` explicitly: an intended override, audited.
- Skill checks: the centre comes from the student, `preventCentreIdInjection`, a tutor only for their own students, graded server-side.
- Skill steps: SUPER_ADMIN only.
- Assessment levels: PATCH is SUPER_ADMIN only; the lessons POST uses `curriculumOwnerFor` and `canEditCurriculumRow`.
- Curriculum, LP-5: `centre-copy` POST/DELETE and `plan` PUT use `editorCentre` (session centre only) and are audited. `suggestions` is tutor only, with the centre from the session, notifies deciders and is audited. `lesson-plans/[id]` is staff only and centre-checked.
- Assessment grid, KPIs and export: centre-scoped (`User.centerId` is non-null in the schema, so the `?? undefined` fail-open can't happen). The export neutralises CSV formulas; so does `supervisor-overview/export` (`csvCell`, `OVERVIEW_ROLES`, same loader as the page).
- Student goals, tutor stars, student traits, group goals, consents, `students/[id]/assessments`, `next-content`, `courses/[id]`: role, centre and parent-child checks present; writes audited. Consents take the centre from the student and refuse `centreId` in the body.
- Academic classes, members and schedule: admin roles, `validateCentreAccess`, teacher and student in the class's centre, audited.
- Centre settings: GET and PUT need `CENTRE_SETTINGS_MANAGE` (or the session-close permission). `writeCentreId` honours `?centreId` for SUPER_ADMIN only. The base GET exposes only tutoring limits. Platform settings: SUPER_ADMIN only. `students/[id]/mastery-rules`: centre plus `isTutorsStudent`.
- Paper work:
  - Upload sniffs magic bytes (JPEG, PNG, WebP, PDF), has a 10 MB cap, random storage keys, and a path-escape guard (`paperFilePath`).
  - It checks consent and refuses a student whose session is ended or not live.
  - Serving uses `paperActor` (staff, own student, parent), `nosniff` and `no-store`.
  - PATCH has `markBlock`, a validated mark and an audit.
- Gamification `award-badge`: staff only, same centre, student target, idempotent, audited.
- Tickets:
  - Centre via `getCentreIdForQuery`/`validateCentreAccess`.
  - VIEW_OWN users are limited to tickets they created or are assigned.
  - Internal comments are hidden from non-admins and never notified.
  - Update, assign, close and escalate are permission-gated; the assignee must be in the centre.
- Notifications: every read, delete and read-all is scoped by `userId: session.user.id`.
- `users/theme` (enum-checked), `users/tour` (own row).
- `lesson-builder`: the course is scoped by centre (and `teacherId` for teachers), and the module and lesson are checked against that course.

## Proposed slices
- **AUD-security-C1: lesson plans stay staff-only (C-H1, C-L1).**
  - Neg: STUDENT and PARENT GET of `/lessons/[id]`, `/assessment-levels/[id]` and `/assessment-levels/[id]/lessons` contain no `contentData` and no `answer` text.
  - Neg: a promotion test GET as a student has no `hint`/`explanation`.
  - Pos: TEACHER still gets the plan via `/lesson-plans/[id]`.
  - Edge: a centre copy's plan doesn't leak; a lesson with null `contentData`.
- **AUD-security-C2: level test integrity (C-M1, C-L2).**
  - Neg: a STUDENT POST to attempts gets 403 (or no `isCorrect` in its response); a second attempt inside the cooldown gets 409.
  - Pos: a tutor submits on the student's behalf and the student is promoted.
  - Edge: a concurrent double submit leaves no PENDING orphan.
- **AUD-security-C3: student status writes can't undo marking (C-M2, C-L6).**
  - Neg: a student SUBMITTED on a MARKED completion gets 409 and the row is unchanged.
  - Neg: a grader score that is a string, or above max, gets 400; COMPLETED is refused while another marker's claim holds it.
  - Pos: a student IN_PROGRESS→SUBMITTED notifies once.
  - Edge: NEEDS_REVISION→SUBMITTED is allowed.
- **AUD-security-C4: ended-for-student on exercises (C-M3, C-L11).**
  - Neg: start with the enrolment of an ended student gets 409 `ENDED_FOR_STUDENT`; submit after the end saves the attempt but writes no ActivityLog and no plan-item DONE.
  - Pos: a live enrolment works.
  - Edge: homework without an enrolment is unaffected.
- **AUD-security-C5: small validation and audit gaps (C-L3, L4, L5, L7, L8, L9, L10, L12, L13).**
  - Neg: FINANCE_ADMIN GET of an internal note gets 403; another centre's `courseId` on a note gets 404; homework `totalScore` above max gets 400; a bad theme or ageTier enum gets 400; manual XP over the daily cap gets 429.
  - Pos: `assessment-grid` search with `%` matches literally; a lesson-builder save writes an audit row; an export writes an audit row.
  - Edge: a super admin creates a class for another centre's teacher and the class lands in the teacher's centre.
