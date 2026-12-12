# FeatureTrace Tour: `tutor-student-scope`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:tutor-student-scope` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `Center` |
| Test files | `tests/api/booking-conflicts.test.ts, tests/api/session-end.test.ts, tests/api/notifications-settle.test.ts, tests/api/session-ended-edits.test.ts,`, `tests/api/help-requests.test.ts, tests/api/status-compare-and-set.test.ts, tests/api/student-read-owner.test.ts`, `tests/api/parent-absences.test.ts, tests/api/parent-absence-withdraw.test.ts, tests/api/parent-absence-notice.test.ts,`, `tests/api/status-compare-and-set.test.ts`, `tests/api/student-read-owner.test.ts`, `tests/api/tutor-note-edit.test.ts`, `tests/api/tutor-student-access.test.ts, tests/api/tutor-student-scope.test.ts, tests/api/student-read-owner.test.ts`, `tests/api/tutor-student-scope.test.ts`, `tests/api/tutor-student-scope.test.ts, tests/api/awards-catalogue.test.ts`, `tests/api/tutor-student-scope.test.ts, tests/api/student-read-owner.test.ts` |
| Files in chain | 32 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/settings/page.tsx`

> "Staff access": tutors see only their own students (centre admins and supervisors, AUD-logic-3).

**Data flow:** this page → prisma.center.findUnique → TutoringSettingsForm → PUT /api/academic/centre-settings (centre-scoped)

**Related files:**
- `components/tutoring/TutoringSettingsForm.tsx`
- `app/api/academic/centre-settings/route.ts`
- `lib/tutoring/capacity.ts`
- `components/templates/FormPage.tsx`

---

**Step 2** — `app/dashboard/tutor/assessment/page.tsx`

> Assessment Grid: the students studentReadWhere allows (AUD-logic-3).

**Data flow:** studentReadWhere → User + placements (centre-scoped)

**Related files:**
- `app/dashboard/tutor/assessment/AssessmentGridClient.tsx`
- `lib/assessment-grid.ts`

---

**Step 3** — `app/dashboard/tutor/students/[studentId]/assessment/page.tsx`

> A student's tuition assessment: 404 outside studentReadWhere (AUD-logic-3).

**Data flow:** canReadStudent → placements (centre-scoped)

**Related files:**
- `app/dashboard/tutor/students/[studentId]/assessment/TutorAssessmentView.tsx`
- `app/dashboard/tutor/students/[studentId]/assessment/report/page.tsx`

---

**Step 4** — `app/dashboard/tutor/students/[studentId]/assessment/report/page.tsx`

> Assessment report: 404 outside studentReadWhere (AUD-logic-3).

**Data flow:** canReadStudent → placements + history (centre-scoped)

**Related files:**
- `app/dashboard/tutor/students/[studentId]/assessment/report/AssessmentReportClient.tsx`

---

**Step 5** — `app/dashboard/tutor/students/[studentId]/page.tsx`

> A tutor opens any student in the centre unless the centre switch keeps them to their own; the

**Data flow:** canReadStudent (404 outside) + isTutorsStudent (actions) → the record (centre-scoped)

**Related files:**
- `app/dashboard/tutor/students/[studentId]/StudentProfileClient.tsx`
- `components/tutoring/GiveStar.tsx`
- `lib/tutor-students.ts`
- `lib/rewards/load.ts (starsForStudent)`

---

**Step 6** — `app/dashboard/tutor/students/[studentId]/promote/page.tsx`

> Promote a student: 404 outside studentReadWhere (AUD-logic-3).

**Data flow:** canReadStudent → placements (centre-scoped)

**Related files:**
- `app/dashboard/tutor/students/[studentId]/promote/PromoteStudentClient.tsx`
- `lib/academic/curriculum.ts`

---

**Step 7** — `app/dashboard/tutor/students/page.tsx`

> My Students: the list is the tutor's own; a search covers the whole centre unless the centre switch is on (AUD-logic-3).

**Data flow:** tutorsOwnOnlyFor + studentReadWhere → User search (centre-scoped)

**Related files:**
- `lib/list-specs.ts, components/list/ListToolbar.tsx`
- `lib/tutor-students.ts`
- `components/tutoring/LevelGapBar.tsx`

---

**Step 8** — `components/TutorStudentScopeForm.tsx`

> Centre switch (AUD-logic-3): tutors see every student in the centre, or only their own.

**Data flow:** this form → PUT /api/academic/centre-settings/tutor-student-scope → Center.settings.tutorsSeeOwnStudentsOnly (centre-scoped)

**Related files:**
- `app/admin/settings/page.tsx, lib/tutor-student-access.ts`

---

### 🔌 Router Layer

**Step 9** — `app/api/academic/centre-settings/tutor-student-scope/route.ts`

> Read/update the AUD-logic-3 switch: do tutors see only their own students?

**Data flow:** Centre Settings → GET/PUT /api/academic/centre-settings/tutor-student-scope → Center.settings.tutorsSeeOwnStudentsOnly (centre-scoped)

**Related files:**
- `lib/tutor-student-access.ts, components/TutorStudentScopeForm.tsx, app/admin/settings/page.tsx`

**Tables:** `Center`

---

**Step 10** — `app/api/academic/help-requests/[id]/route.ts`

> GET: canReadStudentRecord, else 404 (AUD-simplify-7).

**Data flow:** GET /api/academic/help-requests/[id] → canReadStudentRecord → HelpRequest (centre-scoped)

---

**Step 11** — `app/api/academic/sessions/[sessionId]/route.ts`

> A session's roster: a tutor reads another tutor's session only while the centre switch is off (AUD-logic-3).

**Data flow:** GET /api/academic/sessions/[sessionId] → tutorsOwnOnlyFor → Session + enrolments (centre-scoped)

**Related files:**
- `lib/tutoring/booking-conflicts.ts`
- `lib/notifications-db.ts (NOT-10: leaving Scheduled settles SESSION_UNRESOLVED)`
- `lib/tutoring/session-end.ts (AUD-security-5: endedSessionEditBlock)`

---

**Step 12** — `app/api/tickets/route.ts`

> Ask about this session: the own child through studentReadWhere (AUD-simplify-7).

**Data flow:** POST /api/tickets {sessionId, studentId} → studentReadWhere (PARENT) → enrolment (centre-scoped)

---

**Step 13** — `app/api/v1/absences/route.ts`

> POST/DELETE: the own child through studentReadWhere (AUD-simplify-7).

**Data flow:** POST/DELETE /api/v1/absences → studentReadWhere (PARENT) → enrolment (centre-scoped)

---

**Step 14** — `app/api/v1/assessments/route.ts`

> Subject assessments: staff outside studentReadWhere get 404 (AUD-logic-3).

**Data flow:** GET/POST /api/v1/assessments → canReadStudent → SubjectAssessment (centre-scoped)

---

**Step 15** — `app/api/v1/award-redemptions/[id]/route.ts`

> One redemption (GET/PATCH) through redemptionWhere: a tutor only their own students' while the centre switch is on (AUD-logic-3).

**Data flow:** GET/PATCH /api/v1/award-redemptions/[id] → redemptionWhere → studentReadWhere → AwardRedemption (centre-scoped)

---

**Step 16** — `app/api/v1/award-redemptions/route.ts`

> Redemptions list: staff see the students studentReadWhere allows (AUD-logic-3).

**Data flow:** GET /api/v1/award-redemptions → studentReadWhere / canReadStudent → AwardRedemption (centre-scoped)

---

**Step 17** — `app/api/v1/awards/route.ts`

> Award redemptions in the catalogue: staff see the students studentReadWhere allows (AUD-logic-3).

**Data flow:** GET /api/v1/awards?includeRedemptions=true → studentReadWhere → AwardRedemption (centre-scoped)

**Related files:**
- `lib/rewards/catalogue.ts`

---

**Step 18** — `app/api/v1/consents/route.ts`

> POST: the student through studentReadWhere (parent: own child; leaders: centre) (AUD-simplify-7).

**Data flow:** POST /api/v1/consents → studentReadWhere → GuardianConsent (centre-scoped)

---

**Step 19** — `app/api/v1/homework/[id]/route.ts`

> GET: the student through canReadStudent, else 404 (AUD-simplify-7).

**Data flow:** GET /api/v1/homework/[id] → canReadStudent → HomeworkAssignment (centre-scoped)

---

**Step 20** — `app/api/v1/promotion-tests/[id]/attempts/route.ts`

> Level Test attempts: staff see and record for the students studentReadWhere allows (AUD-logic-3).

**Data flow:** GET/POST /api/v1/promotion-tests/[id]/attempts → studentReadWhere / canReadStudent → AgePromotionAttempt (centre-scoped)

---

**Step 21** — `app/api/v1/student-goals/[id]/route.ts`

> One goal: anyone outside studentReadWhere gets 404 (AUD-logic-3, AUD-simplify-7).

**Data flow:** GET/PATCH/DELETE /api/v1/student-goals/[id] → canReadStudent → StudentGoal (centre-scoped)

---

**Step 22** — `app/api/v1/student-goals/route.ts`

> Goals list and create: staff read the students studentReadWhere allows (AUD-logic-3).

**Data flow:** GET/POST /api/v1/student-goals → studentReadWhere / canReadStudent → StudentGoal (centre-scoped)

---

**Step 23** — `app/api/v1/student-placements/[id]/lesson-completions/route.ts`

> GET: canReadStudentRecord, else 404 (AUD-simplify-7).

**Data flow:** GET /api/v1/student-placements/[id]/lesson-completions → canReadStudentRecord → AgeLessonCompletion (centre-scoped)

---

**Step 24** — `app/api/v1/student-placements/[id]/route.ts`

> GET: canReadStudentRecord, else 404 (AUD-simplify-7).

**Data flow:** GET /api/v1/student-placements/[id] → canReadStudentRecord → StudentAgeAssessment (centre-scoped)

---

**Step 25** — `app/api/v1/student-placements/bulk/route.ts`

> Bulk placement: staff place only the students studentReadWhere allows (AUD-logic-3).

**Data flow:** POST /api/v1/student-placements/bulk → canReadStudent → StudentAgeAssessment (centre-scoped)

---

**Step 26** — `app/api/v1/student-traits/route.ts`

> Strengths and weaknesses: staff outside studentReadWhere get 404 (AUD-logic-3).

**Data flow:** GET/POST /api/v1/student-traits → canReadStudent → StudentStrengthWeakness (centre-scoped)

---

**Step 27** — `app/api/v1/tutor-notes/[id]/route.ts`

> One note: anyone outside studentReadWhere gets 404 (AUD-logic-3, AUD-simplify-7).

**Data flow:** GET /api/v1/tutor-notes/[id] → canReadStudent → TutorNote (centre-scoped)

**Related files:**
- `lib/tutor-notes.ts`

---

**Step 28** — `app/api/v1/tutor-notes/route.ts`

> Notes list and create: staff read the students studentReadWhere allows (AUD-logic-3).

**Data flow:** GET/POST /api/v1/tutor-notes → studentReadWhere / canReadStudent → TutorNote (centre-scoped)

---

**Step 29** — `app/api/v1/tutor-stars/route.ts`

> Stars: staff outside studentReadWhere get 404 (AUD-logic-3).

**Data flow:** GET/POST /api/v1/tutor-stars → canReadStudent → TutorStar (centre-scoped)

---

### ⚙️ Service Layer

**Step 30** — `lib/tutor-student-access.ts`

> AUD-logic-3: which students a staff member may read. Tutors read the whole centre

**Data flow:** tutorId + centreId + studentId → prisma.user.count(tutorStudentWhere ∧ id);

**Related files:**
- `lib/tutor-students.ts (tutorStudentWhere)`
- `app/api/academic/centre-settings/tutor-student-scope/route.ts, components/TutorStudentScopeForm.tsx`
- `app/dashboard/tutor/students/[studentId]/page.tsx`

---

### 🧪 Test Layer

**Step 31** — `tests/api/student-read-owner.test.ts`

> AUD-simplify-7 (M5): every "may this user read this student" check goes through

**Data flow:** tests → GET routes (assessments, traits, goal, note, help request, homework, stars, placement, lesson completions)

**Related files:**
- `lib/tutor-student-access.ts`

---

**Step 32** — `tests/api/tutor-student-scope.test.ts`

> AUD-logic-3: tutors read every student in the centre unless the centre switches on

**Data flow:** tests → studentReadWhere / canReadStudent · PUT tutor-student-scope · GET homework / student-goals / tutor-notes (centre-scoped)

**Related files:**
- `lib/tutor-student-access.ts, app/api/academic/centre-settings/tutor-student-scope/route.ts`

---
