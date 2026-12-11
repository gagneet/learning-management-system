# FeatureTrace Tour: `lesson-plans`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:lesson-plans` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `ActivityLog` |
| Test files | `tests/api/booking-conflicts.test.ts`, `tests/api/centre-lesson-page.test.ts`, `tests/api/centre-lessons-routes.test.ts`, `tests/api/centre-lessons.test.ts`, `tests/api/centre-lessons.test.ts, tests/api/lesson-plan-editor.test.ts`, `tests/api/centre-new-lesson.test.ts`, `tests/api/english-practice.test.ts`, `tests/api/lesson-plan-content.test.ts`, `tests/api/lesson-plan-view.test.ts`, `tests/api/lesson-plan.test.ts`, `tests/api/lesson-player.test.ts`, `tests/api/lesson-suggest-page.test.ts`, `tests/api/lesson-suggestion-follow-ups.test.ts`, `tests/api/lesson-suggestions.test.ts`, `tests/api/paper-pack.test.ts`, `tests/api/seed-curriculum.test.ts`, `tests/api/skill-map.test.ts`, `tests/api/student-lesson-page.test.ts`, `tests/api/student-lesson-route.test.ts`, `tests/api/student-lesson.test.ts`, `tests/api/tutoring-work-record.test.ts`, `tests/api/tutoring-workspace.test.ts` |
| Files in chain | 66 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/assessments/[levelId]/lessons/[lessonId]/page.tsx`

> LP-5: one level lesson for a centre leader: the platform plan with Copy to my centre, or the centre's copy in the editor.

**Data flow:** auth() (leader) → AgeAssessmentLesson (platform or own centre) → lessonPlanOf / platformChanged → LessonPlanView | LessonPlanEditor + CentreLessonActions (centre-scoped)

**Related files:**
- `components/curriculum/LessonPlanEditor.tsx`
- `components/curriculum/CentreLessonActions.tsx`
- `lib/curriculum/centre-lessons.ts`
- `lib/curriculum/centre-lessons-db.ts`

---

**Step 2** — `app/admin/assessments/[levelId]/lessons/new/page.tsx`

> LP-5b: a leader writes a new lesson for a level and subject (the next free number) in the plan editor.

**Data flow:** auth() (leader) → AgeAssessmentLesson numbers (visibleCurriculum + resolveLessons) → nextLessonNumber → LessonPlanEditor → POST /api/v1/assessment-levels/[id]/lessons (centre-scoped)

**Related files:**
- `components/curriculum/LessonPlanEditor.tsx`
- `app/api/v1/assessment-levels/[id]/lessons/route.ts`
- `lib/curriculum/centre-lessons.ts`

---

**Step 3** — `app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/LessonDetailClient.tsx`

> LP-3: "Learn the lesson" card when the lesson has a plan.

**Data flow:** page → LessonDetailClient → POST /api/v1/student-placements/[id]/lesson-completions (status flow); practice → /dashboard/student/exercises/[id] (centre-scoped)

**Related files:**
- `components/exercises/player/PlayerHeader.tsx`
- `components/exercises/player/parts.tsx`

---

**Step 4** — `app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/page.tsx`

> LP-3: a lesson with a plan offers "Learn the lesson" (the student's online lesson).

**Data flow:** placement (own) → lesson (effective for centre) → its active exercises + own handed-in attempts → LessonDetailClient (centre-scoped)

**Related files:**
- `components/exercises/player/PlayerHeader.tsx`
- `app/dashboard/student/lessons/[lessonId]/page.tsx (LP-3: "Learn the lesson")`
- `app/api/v1/student-placements/[id]/lesson-completions/route.ts`

---

**Step 5** — `app/dashboard/student/lessons/[lessonId]/StudentLessonClient.tsx`

> The student's online lesson, one screen at a time: Learn → See it → Try one → Quick Check (by age tier).

**Data flow:** page (studentView only) → lessonScreens → GET ?revealed=1 (worked answers), POST TRY / OPENED → /api/v1/student-lessons/[lessonId] (centre-scoped)

**Related files:**
- `lib/curriculum/student-lesson.ts`
- `app/api/v1/student-lessons/[lessonId]/route.ts`
- `components/exercises/player/PlayerHeader.tsx`

---

**Step 6** — `app/dashboard/student/lessons/[lessonId]/page.tsx`

> The student's online lesson (LP-3), from a plan item (?item=) or the level's lesson page; no plan → straight to the Quick Check.

**Data flow:** auth() (student) → loadStudentLesson (own level or own plan item, own centre) → studentView(plan) only → StudentLessonClient (centre-scoped)

**Related files:**
- `lib/curriculum/student-lesson-db.ts`
- `app/dashboard/student/lessons/[lessonId]/StudentLessonClient.tsx`
- `components/tutoring/StudentWorkspace.tsx`

---

**Step 7** — `app/dashboard/tutor/lessons/[lessonId]/suggest/page.tsx`

> LP-5c: a tutor suggests a change to the lesson their centre uses, in the plan editor; a leader decides it in Approvals.

**Data flow:** auth() (tutor) → AgeAssessmentLesson (platform → the centre's copy if any) → lessonPlanOf → LessonPlanEditor → POST /api/v1/lessons/[lessonId]/suggestions (centre-scoped)

**Related files:**
- `app/api/v1/lessons/[lessonId]/suggestions/route.ts`
- `components/curriculum/LessonPlanEditor.tsx`
- `components/curriculum/LessonPlanButton.tsx`

---

**Step 8** — `app/dashboard/tutor/planner/page.tsx`

> LP-2: a library lesson with a plan (the resolved lesson's, centre copy first) offers "Plan".

**Data flow:** auth() → prisma (centre students + ACTIVE placements, their current level lessons + exercises, centre settings, each student's sessions

**Related files:**
- `app/dashboard/tutor/planner/SessionPlannerClient.tsx`
- `components/tutoring/PlanSessionForm.tsx`
- `lib/tutoring/session-views.ts`
- `app/api/academic/sessions/manage/route.ts`
- `lib/tutoring/booking-conflicts.ts`

---

**Step 9** — `app/dashboard/tutor/sessions/[id]/live/page.tsx`

> LP-2: the focused student's level lessons that have a plan get a "Plan" button (side panel).

**Data flow:** auth() → canRunConsole → Session + enrolments + plans + help + ActivityLog + open video joins + register

**Related files:**
- `lib/tutoring/console.ts`
- `components/tutoring/TutorConsole.tsx`
- `components/tutoring/ConsoleParts.tsx`

---

**Step 10** — `app/dashboard/tutor/skill-map/page.tsx`

> LP-2: each step shows the lesson plan the tutor's centre uses (its own copy wins), and prints it on its own; LP-4: and its Lesson pack (staff only).

**Data flow:** auth() → effectiveSteps (code steps with the admin's stored wording; global platform content, no centre data) → step cards, one paper or one Practice Sheet

**Related files:**
- `lib/curriculum/index.ts`
- `lib/curriculum/papers.ts`
- `lib/curriculum/ac9.ts`

---

**Step 11** — `app/dashboard/tutor/suggestions/page.tsx`

> LP-15: a tutor's own lesson suggestions in their centre, with status and the leader's reason.

**Data flow:** auth() (tutor) → ApprovalRequest LESSON_SUGGESTION (requestedById = the tutor, centreId from the session) → list (centre-scoped)

**Related files:**
- `lib/curriculum/lesson-suggestions.ts`
- `app/dashboard/tutor/lessons/[lessonId]/suggest/page.tsx`

---

**Step 12** — `components/curriculum/CentreLessonActions.tsx`

> LP-5: the Copy to my centre and Use the platform version buttons.

**Data flow:** button → POST/DELETE /api/v1/lessons/[lessonId]/centre-copy → the copy's (or platform lesson's) page (centre-scoped)

**Related files:**
- `app/api/v1/lessons/[lessonId]/centre-copy/route.ts`
- `app/admin/assessments/[levelId]/lessons/[lessonId]/page.tsx`

---

**Step 13** — `components/curriculum/LessonPackView.tsx`

> The paper lesson pack (LP-4): student copy = worksheet in three tiers; answer copy (staff only) = tutor plan + worksheet with the key.

**Data flow:** Skill Map page (staff only, ?pack=) → plan resolved for the centre + step → packWorksheet → print (A4, same CSS as the Practice Sheet) (centre-scoped)

**Related files:**
- `lib/curriculum/paper-pack.ts`
- `components/curriculum/LessonPlanView.tsx`
- `app/dashboard/tutor/skill-map/page.tsx`

---

**Step 14** — `components/curriculum/LessonPlanButton.tsx`

> "Lesson plan" button: fetches the plan the tutor's centre uses and opens it in a side panel.

**Data flow:** planner Library / console "Today's plan" → GET /api/v1/lesson-plans/[lessonId] → LessonPlanView (centre-scoped)

**Related files:**
- `app/api/v1/lesson-plans/[lessonId]/route.ts`
- `components/curriculum/LessonPlanView.tsx`
- `components/tutoring/PlanSessionForm.tsx`
- `components/tutoring/TutorConsole.tsx`

---

**Step 15** — `components/curriculum/LessonPlanEditor.tsx`

> LP-5: the form over a LessonPlan (lists as add/remove rows); the server validates with parseLessonPlan and its field errors show here.

**Data flow:** LessonPlan + title + Quick Check wording → PUT/POST `action` → { errors } shown at each field (centre-scoped)

**Related files:**
- `lib/curriculum/centre-lessons.ts`
- `app/api/v1/lessons/[lessonId]/plan/route.ts`
- `app/admin/assessments/[levelId]/lessons/[lessonId]/page.tsx`

---

**Step 16** — `components/curriculum/LessonPlanView.tsx`

> One view of a lesson plan for staff (Skill Map step, planner and console side panel); prints cleanly.

**Data flow:** LessonPlan (resolved for the centre by the caller) → sections in teaching order, worked answers shown (staff only, centre-scoped)

**Related files:**
- `lib/curriculum/lesson-plan.ts`
- `components/curriculum/LessonPlanButton.tsx`
- `app/dashboard/tutor/skill-map/page.tsx`

---

**Step 17** — `components/tutoring/PlanSessionForm.tsx`

> Library: a lesson with a plan offers "Plan" (LessonPlanButton side panel).

**Data flow:** this form → POST /api/academic/sessions/manage (startLocal in centre time) → session plan page (centre-scoped)

**Related files:**
- `app/api/academic/sessions/manage/route.ts`
- `app/dashboard/tutor/planner/page.tsx`
- `components/tutoring/GroupSizeWarning.tsx`
- `lib/tutoring/session-views.ts (previewPlans / planLanes — same rules as the server)`
- `lib/tutoring/booking-conflicts.ts (overlaps — same rule as the server)`

---

**Step 18** — `components/tutoring/StudentWorkspace.tsx`

> LP-3: the current item's level lesson with a plan offers "Learn the lesson" (?item= notes it on the plan item).

**Data flow:** page props → PATCH /api/academic/plan-items/[id], POST /api/v1/help-requests → router.refresh (centre-scoped)

**Related files:**
- `lib/tutoring/workspace.ts`
- `app/dashboard/student/session/[sessionId]/page.tsx`
- `app/api/academic/plan-items/[id]/route.ts`
- `components/tutoring/DeviceCheck.tsx`
- `app/dashboard/student/lessons/[lessonId]/page.tsx (LP-3: "Learn the lesson")`

---

**Step 19** — `components/tutoring/TutorConsole.tsx`

> Focus panel: "Plan" opens the lesson plan of each level lesson in the student's plan (LessonPlanButton); the work record names "Opened the lesson" and "Finished Try one" (LP-3).

**Data flow:** console page props → POST visits, PATCH help-requests, POST tutor-notes, PUT session status, POST reopen,

**Related files:**
- `lib/tutoring/console.ts`
- `components/tutoring/ConsoleParts.tsx`
- `app/dashboard/tutor/sessions/[id]/live/page.tsx`
- `components/tutoring/PlanEditor.tsx`

---

### 🔌 Router Layer

**Step 20** — `app/api/v1/lesson-plans/[lessonId]/route.ts`

> The lesson plan for staff: the lesson the caller's centre uses (its own copy wins) and its plan.

**Data flow:** auth() (staff) → AgeAssessmentLesson by id (own centre or platform) → effectivePlanLessons → { lessonId, title, stepCode, plan, passage } (centre-scoped)

**Related files:**
- `lib/curriculum/lesson-plan-db.ts`
- `components/curriculum/LessonPlanButton.tsx`

---

**Step 21** — `app/api/v1/lessons/[lessonId]/centre-copy/route.ts`

> LP-5: Copy to my centre (POST, a platform lesson) and Use the platform version (DELETE, the centre's copy).

**Data flow:** auth() (leader) → editorCentre (session centre only) → copyLessonToCentre / removeCentreLesson → audit (centre-scoped)

**Related files:**
- `lib/curriculum/centre-lessons-db.ts`
- `app/admin/assessments/[levelId]/lessons/[lessonId]/page.tsx`

---

**Step 22** — `app/api/v1/lessons/[lessonId]/plan/route.ts`

> LP-5: save the centre's own lesson (title, plan, Quick Check wording), validated on the server.

**Data flow:** auth() (leader) → editorCentre (session centre only) → parseCentreLessonInput (parseLessonPlan) → saveCentreLesson → audit (centre-scoped)

**Related files:**
- `lib/curriculum/centre-lessons.ts`
- `lib/curriculum/centre-lessons-db.ts`
- `components/curriculum/LessonPlanEditor.tsx`

---

**Step 23** — `app/api/v1/lessons/[lessonId]/suggestions/route.ts`

> LP-5c: a tutor sends a suggested change to a lesson; it waits in Approvals for a leader.

**Data flow:** auth() (tutor) → suggestableLesson (platform or own centre) → parseCentreLessonInput → ApprovalRequest LESSON_SUGGESTION (centreId from the session) → audit → notifySuggestionArrived (deciders in the same centre) (centre-scoped)

**Related files:**
- `lib/curriculum/lesson-suggestions.ts`
- `app/dashboard/tutor/lessons/[lessonId]/suggest/page.tsx`

---

**Step 24** — `app/api/v1/student-lessons/[lessonId]/route.ts`

> The online lesson for the student: its plan (studentView only), the Try one check, and what is noted on the plan item.

**Data flow:** auth() (student) → loadStudentLesson (own level or own plan item, own centre) → studentView / checkTry → recordWork(LESSON_OPENED | LESSON_TRY_DONE) (centre-scoped)

**Related files:**
- `lib/curriculum/student-lesson-db.ts`
- `lib/curriculum/student-lesson.ts`
- `lib/tutoring/work-record.ts`
- `app/dashboard/student/lessons/[lessonId]/StudentLessonClient.tsx`

---

### ⚙️ Service Layer

**Step 25** — `lib/curriculum/centre-lessons-db.ts`

> LP-5: copy a platform lesson to a centre (with its Quick Check), save the centre's plan, go back to the platform version.

**Data flow:** AgeAssessmentLesson (platform, centreId NULL) → centre copy (centreId from the session) + Exercise copies; upcoming TODO plan items re-pointed (centre-scoped)

**Related files:**
- `lib/curriculum/centre-lessons.ts`
- `lib/academic/curriculum.ts`
- `app/api/v1/lessons/[lessonId]/centre-copy/route.ts`
- `app/api/v1/lessons/[lessonId]/plan/route.ts`

---

**Step 26** — `lib/curriculum/lesson-plan-db.ts`

> Loads the lesson a centre uses in place of platform lessons (its own copy wins) with its plan.

**Data flow:** AgeAssessmentLesson (visibleCurriculum(centre) → resolveLessons) → lessonPlanOf → GET /api/v1/lesson-plans/[lessonId], tutor Skill Map (centre-scoped)

**Related files:**
- `lib/curriculum/lesson-plan.ts`
- `lib/academic/curriculum.ts`
- `app/api/v1/lesson-plans/[lessonId]/route.ts`
- `app/dashboard/tutor/skill-map/page.tsx`

---

**Step 27** — `lib/curriculum/lesson-suggestions.ts`

> LP-5c: a tutor suggests a change to a level lesson; a leader accepts it (written to the centre's copy) or declines it.

**Data flow:** POST /api/v1/lessons/[lessonId]/suggestions → ApprovalRequest LESSON_SUGGESTION (centre from the session) → notifyAll (deciders in that centre) → approve route → prepareSuggestion / applySuggestion → centre copy → notify (the tutor) (centre-scoped)

**Related files:**
- `lib/curriculum/centre-lessons.ts`
- `lib/curriculum/centre-lessons-db.ts`
- `app/api/v1/lessons/[lessonId]/suggestions/route.ts`
- `app/api/governance/approvals/[id]/approve/route.ts`

---

**Step 28** — `lib/curriculum/student-lesson-db.ts`

> Which level lesson a student may open (own level in their centre, or on their own plan item) and its plan.

**Data flow:** AgeAssessmentLesson (own centre or platform) + StudentAgeAssessment (own level) | SessionPlanItem (own) → effectivePlanLessons → page / route (centre-scoped)

**Related files:**
- `lib/curriculum/lesson-plan-db.ts`
- `lib/curriculum/student-lesson.ts`
- `app/api/v1/student-lessons/[lessonId]/route.ts`
- `app/dashboard/student/lessons/[lessonId]/page.tsx`

---

**Step 29** — `lib/tutoring/work-record.ts`

> LP-3: LESSON_OPENED and LESSON_TRY_DONE note the student's online lesson on the plan item.

**Data flow:** exercise/help/note/paper/plan routes → recordWork → ActivityLog (centre-scoped)

**Related files:**
- `app/api/v1/exercises/[id]/start/route.ts`
- `app/api/v1/exercises/[id]/submit/route.ts`
- `app/api/academic/help-requests/route.ts`
- `app/api/v1/tutor-notes/route.ts`

**Tables:** `ActivityLog`

---

**Step 30** — `lib/tutoring/workspace.ts`

> LP-3: each item says whether its level lesson has a plan (lessonId), for "Learn the lesson".

**Data flow:** /dashboard/student/session/[sessionId] → loadStudentWorkspace → StudentSessionEnrollment + SessionPlanItem + own AttendanceRecord (centre-scoped)

**Related files:**
- `app/dashboard/student/session/[sessionId]/page.tsx`
- `components/tutoring/StudentWorkspace.tsx`
- `lib/tutoring/plan.ts`
- `lib/tutoring/plan-item.ts (currentPlanItem; client code imports it from there, never from here)`

---

### 🏛 Domain Layer

**Step 31** — `lib/curriculum/centre-lessons.ts`

> LP-5 rules for a centre's own lesson: where a copy came from, whether the platform plan changed since, and the editor's input.

**Data flow:** AgeAssessmentLesson.contentData (copiedFrom, lessonPlan) + editor body → parseCentreLessonInput / rewordQuestions / platformChanged (centre-scoped)

**Related files:**
- `lib/curriculum/centre-lessons-db.ts`
- `lib/curriculum/lesson-plan.ts`
- `app/api/v1/lessons/[lessonId]/plan/route.ts`

---

**Step 32** — `lib/curriculum/english-practice.ts`

> LP-14: each English step's practice bank, kept apart from its Quick Check (pack Stretch tier, Practice Sheet).

**Data flow:** ENGLISH_PRACTICE → english.ts (StepDef.practice) → packWorksheet / practiceSheetItems (global)

**Related files:**
- `lib/curriculum/english.ts`
- `lib/curriculum/paper-pack.ts`

---

**Step 33** — `lib/curriculum/lesson-plan.ts`

> One LessonPlan shape for every level lesson: validated, stored in AgeAssessmentLesson.contentData.lessonPlan; platform plans live in code.

**Data flow:** lib/curriculum/plans (platform, global) or contentData.lessonPlan (centre copy, centre-scoped) → parseLessonPlan / lessonPlanOf → seed, tutor plan view, student lesson (studentView)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `prisma/seed-curriculum.ts`
- `lib/academic/curriculum.ts`

---

**Step 34** — `lib/curriculum/paper-pack.ts`

> The paper lesson pack's worksheet (LP-4): three tiers from the plan's practice and the step's questions.

**Data flow:** LessonPlan (resolved for the centre) + StepDef.items(variant) (Maths) or StepDef.practice (English) → packWorksheet → LessonPackView; practiceSheetItems → Practice Sheet (global)

**Related files:**
- `lib/curriculum/lesson-plan.ts`
- `lib/curriculum/skill-map.ts`
- `components/curriculum/LessonPackView.tsx`

---

**Step 35** — `lib/curriculum/plans/english-1.ts`

> Year 1 English lesson plans (LP-6), one per Skill Map step, written for AetherLearn.

**Data flow:** ENGLISH_1_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/english.ts`

---

**Step 36** — `lib/curriculum/plans/english-2.ts`

> Year 2 English lesson plans (LP-7), one per Skill Map step, written for AetherLearn.

**Data flow:** ENGLISH_2_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/english.ts`

---

**Step 37** — `lib/curriculum/plans/english-3.ts`

> Year 3 English lesson plans (LP-8), one per Skill Map step, written for AetherLearn.

**Data flow:** ENGLISH_3_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/english.ts`

---

**Step 38** — `lib/curriculum/plans/english-4.ts`

> Year 4 English lesson plans (LP-9), one per Skill Map step, written for AetherLearn.

**Data flow:** ENGLISH_4_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/english.ts`

---

**Step 39** — `lib/curriculum/plans/english-5.ts`

> Year 5 English lesson plans (LP-10), one per Skill Map step, written for AetherLearn.

**Data flow:** ENGLISH_5_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/english.ts`

---

**Step 40** — `lib/curriculum/plans/english-6.ts`

> Year 6 English lesson plans (LP-11), one per Skill Map step, written for AetherLearn.

**Data flow:** ENGLISH_6_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/english.ts`

---

**Step 41** — `lib/curriculum/plans/index.ts`

> Every platform lesson plan, keyed by Skill Map step code.

**Data flow:** plans/<subject>-<year>.ts → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/lesson-plan.ts`
- `prisma/seed-curriculum.ts`

---

**Step 42** — `lib/curriculum/plans/maths-1.ts`

> Year 1 Mathematics lesson plans (LP-6), one per Skill Map step, written for AetherLearn.

**Data flow:** MATHS_1_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/maths.ts`

---

**Step 43** — `lib/curriculum/plans/maths-2.ts`

> Year 2 Mathematics lesson plans (LP-7), one per Skill Map step, written for AetherLearn.

**Data flow:** MATHS_2_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/maths.ts`

---

**Step 44** — `lib/curriculum/plans/maths-3.ts`

> Year 3 Mathematics lesson plans (LP-8), one per Skill Map step, written for AetherLearn.

**Data flow:** MATHS_3_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/maths.ts`

---

**Step 45** — `lib/curriculum/plans/maths-4.ts`

> Year 4 Mathematics lesson plans (LP-9), one per Skill Map step, written for AetherLearn.

**Data flow:** MATHS_4_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/maths.ts`

---

**Step 46** — `lib/curriculum/plans/maths-5.ts`

> Year 5 Mathematics lesson plans (LP-10), one per Skill Map step, written for AetherLearn.

**Data flow:** MATHS_5_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/maths.ts`

---

**Step 47** — `lib/curriculum/plans/maths-6.ts`

> Year 6 Mathematics lesson plans (LP-11), one per Skill Map step, written for AetherLearn.

**Data flow:** MATHS_6_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/maths.ts`

---

**Step 48** — `lib/curriculum/student-lesson.ts`

> The online lesson for the student (LP-3): Learn → See it → Try one → Quick Check, shaped by age tier.

**Data flow:** studentView(plan) → lessonScreens / screenText (client screens, Read to me); plan's Try one item → checkTry on the server (global)

**Related files:**
- `lib/curriculum/lesson-plan.ts`
- `lib/curriculum/student-lesson-db.ts`
- `app/api/v1/student-lessons/[lessonId]/route.ts`
- `app/dashboard/student/lessons/[lessonId]/StudentLessonClient.tsx`

---

### 🌱 Seed Layer

**Step 49** — `prisma/seed-curriculum.ts`

> skillLessons puts a step's platform lesson plan in its lesson's contentData.

**Data flow:** lib/curriculum (steps, papers, plans) → seedTree (English, Maths; band steps via seed-level-exercises) → SkillNode, SkillStep, StartingPointCheck, AgePromotionTest; skillLessons / skillExercise → prisma/seed.ts → AgeAssessmentLesson (centreId NULL, contentData.lessonPlan) + Exercise (global)

**Related files:**
- `prisma/seed.ts`
- `lib/curriculum/bands.ts`
- `prisma/seed-level-exercises.ts`
- `lib/curriculum/index.ts`
- `lib/curriculum/papers.ts`

---

### 🧪 Test Layer

**Step 50** — `tests/api/centre-lesson-page.test.ts`

> LP-5: the leader's lesson page (platform plan + Copy to my centre, or the copy in the editor).

**Data flow:** tests → app/admin/assessments/[levelId]/lessons/[lessonId]/page.tsx (centre-scoped)

---

**Step 51** — `tests/api/centre-lessons-routes.test.ts`

> LP-5: Copy to my centre, Edit plan, Use the platform version (who may, what is written, what is audited).

**Data flow:** tests → POST/DELETE /api/v1/lessons/[lessonId]/centre-copy · PUT /api/v1/lessons/[lessonId]/plan · centre-lessons-db (centre-scoped)

**Related files:**
- `lib/curriculum/centre-lessons-db.ts`

---

**Step 52** — `tests/api/centre-lessons.test.ts`

> LP-5: the rules for a centre's copy of a lesson (copied-from marker, platform changed, Quick Check wording, save input).

**Data flow:** tests → lib/curriculum/centre-lessons.ts (pure, centre-scoped)

---

**Step 53** — `tests/api/centre-new-lesson.test.ts`

> LP-5b: a leader writes a new lesson for a level (POST /api/v1/assessment-levels/[id]/lessons with a plan).

**Data flow:** tests → POST /api/v1/assessment-levels/[id]/lessons (centre-scoped)

---

**Step 54** — `tests/api/english-practice.test.ts`

> LP-14: every English step has a practice bank apart from its Quick Check; packs and Practice Sheets use it.

**Data flow:** tests → ENGLISH_STEPS.practice · practiceProblems · packWorksheet · practiceSheetItems (global)

**Related files:**
- `lib/curriculum/english.ts`
- `lib/curriculum/english-practice.ts`
- `lib/curriculum/paper-pack.ts`

---

**Step 55** — `tests/api/lesson-plan-content.test.ts`

> LP-6: checks on platform lesson plan content. The general rules run on every plan in

**Data flow:** tests → PLATFORM_PLANS (lib/curriculum/plans) · studentView · step Quick Checks (global)

---

**Step 56** — `tests/api/lesson-plan-editor.test.ts`

> LP-5: the lesson plan editor shows every LessonPlan field, and the Quick Check wording only when there is one.

**Data flow:** tests → components/curriculum/LessonPlanEditor.tsx (centre-scoped)

---

**Step 57** — `tests/api/lesson-plan-not-leaked.test.ts`

> 2.8.1 (audit C-H1): the lesson and level GETs never return a lesson plan (answers, support note).

**Data flow:** GET /api/v1/lessons/[id], /assessment-levels/[id], /assessment-levels/[id]/lessons → withoutPlan (global)

---

**Step 58** — `tests/api/lesson-plan-view.test.ts`

> LP-2: the lesson plan for the tutor (route, centre copy, view).

**Data flow:** tests → GET /api/v1/lesson-plans/[lessonId] · effectivePlanLessons · LessonPlanView (centre-scoped)

---

**Step 59** — `tests/api/lesson-plan.test.ts`

> LP-1: one LessonPlan shape, validated, stored in AgeAssessmentLesson.contentData; platform plans in code.

**Data flow:** tests → parseLessonPlan / studentView / lessonPlanOf / withPlan / platformPlanErrors / skillLessons (global)

---

**Step 60** — `tests/api/lesson-suggest-page.test.ts`

> LP-5c: the tutor's Suggest a change page (the lesson the centre uses, in the editor with a note).

**Data flow:** tests → app/dashboard/tutor/lessons/[lessonId]/suggest/page.tsx (centre-scoped)

---

**Step 61** — `tests/api/lesson-suggestion-follow-ups.test.ts`

> LP-15: leaders who can decide a lesson suggestion are told it arrived; the tutor is told the decision; tutors list their own.

**Data flow:** tests → POST suggestions · approve / reject (LESSON_SUGGESTION) → notifyAll / notify · /dashboard/tutor/suggestions (centre-scoped)

**Related files:**
- `lib/curriculum/lesson-suggestions.ts, lib/notifications.ts, app/dashboard/tutor/suggestions/page.tsx`

---

**Step 62** — `tests/api/lesson-suggestions.test.ts`

> LP-5c: a tutor suggests a change to a lesson; a leader accepts (written to the centre copy) or declines.

**Data flow:** tests → POST /api/v1/lessons/[lessonId]/suggestions · POST /api/governance/approvals/[id]/approve|reject (LESSON_SUGGESTION) (centre-scoped)

**Related files:**
- `lib/curriculum/lesson-suggestions.ts`

---

**Step 63** — `tests/api/paper-pack.test.ts`

> LP-4: the paper lesson pack (worksheet in three tiers, answer key, tutor plan) and who may print the answers.

**Data flow:** tests → packWorksheet · LessonPackView · Skill Map page (pack=) (global)

**Related files:**
- `lib/curriculum/paper-pack.ts`
- `components/curriculum/LessonPackView.tsx`
- `app/dashboard/tutor/skill-map/page.tsx`

---

**Step 64** — `tests/api/student-lesson-page.test.ts`

> LP-3: the student lesson page's payload (studentView only), its way in and its edges.

**Data flow:** tests → app/dashboard/student/lessons/[lessonId]/page.tsx · StudentLessonClient (centre-scoped)

**Related files:**
- `app/dashboard/student/lessons/[lessonId]/page.tsx`
- `app/dashboard/student/lessons/[lessonId]/StudentLessonClient.tsx`

---

**Step 65** — `tests/api/student-lesson-route.test.ts`

> LP-3: who reaches a student lesson, what its payload holds, and what is recorded on the plan item.

**Data flow:** tests → GET/POST /api/v1/student-lessons/[lessonId] · loadStudentLesson (centre-scoped)

**Related files:**
- `app/api/v1/student-lessons/[lessonId]/route.ts`
- `lib/curriculum/student-lesson-db.ts`

---

**Step 66** — `tests/api/student-lesson.test.ts`

> LP-3: the online lesson for the student (screens by age band, Try one check).

**Data flow:** tests → lessonScreens / screenText / tryItem / checkTry (global)

**Related files:**
- `lib/curriculum/student-lesson.ts`

---
