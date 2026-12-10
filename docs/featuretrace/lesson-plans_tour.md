# FeatureTrace Tour: `lesson-plans`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:lesson-plans` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/booking-conflicts.test.ts`, `tests/api/lesson-plan-content.test.ts`, `tests/api/lesson-plan-view.test.ts`, `tests/api/lesson-plan.test.ts`, `tests/api/paper-pack.test.ts`, `tests/api/seed-curriculum.test.ts`, `tests/api/skill-map.test.ts` |
| Files in chain | 28 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/tutor/planner/page.tsx`

> LP-2: a library lesson with a plan (the resolved lesson's, centre copy first) offers "Plan".

**Data flow:** auth() → prisma (centre students + ACTIVE placements, their current level lessons + exercises, centre settings, each student's sessions

**Related files:**
- `app/dashboard/tutor/planner/SessionPlannerClient.tsx`
- `components/tutoring/PlanSessionForm.tsx`
- `lib/tutoring/session-views.ts`
- `app/api/academic/sessions/manage/route.ts`
- `lib/tutoring/booking-conflicts.ts`

---

**Step 2** — `app/dashboard/tutor/sessions/[id]/live/page.tsx`

> LP-2: the focused student's level lessons that have a plan get a "Plan" button (side panel).

**Data flow:** auth() → canRunConsole → Session + enrolments + plans + help + ActivityLog + open video joins + register

**Related files:**
- `lib/tutoring/console.ts`
- `components/tutoring/TutorConsole.tsx`
- `components/tutoring/ConsoleParts.tsx`

---

**Step 3** — `app/dashboard/tutor/skill-map/page.tsx`

> LP-2: each step shows the lesson plan the tutor's centre uses (its own copy wins), and prints it on its own; LP-4: and its Lesson pack (staff only).

**Data flow:** auth() → effectiveSteps (code steps with the admin's stored wording; global platform content, no centre data) → step cards, one paper or one Practice Sheet

**Related files:**
- `lib/curriculum/index.ts`
- `lib/curriculum/papers.ts`
- `lib/curriculum/ac9.ts`

---

**Step 4** — `components/curriculum/LessonPackView.tsx`

> The paper lesson pack (LP-4): student copy = worksheet in three tiers; answer copy (staff only) = tutor plan + worksheet with the key.

**Data flow:** Skill Map page (staff only, ?pack=) → plan resolved for the centre + step → packWorksheet → print (A4, same CSS as the Practice Sheet) (centre-scoped)

**Related files:**
- `lib/curriculum/paper-pack.ts`
- `components/curriculum/LessonPlanView.tsx`
- `app/dashboard/tutor/skill-map/page.tsx`

---

**Step 5** — `components/curriculum/LessonPlanButton.tsx`

> "Lesson plan" button: fetches the plan the tutor's centre uses and opens it in a side panel.

**Data flow:** planner Library / console "Today's plan" → GET /api/v1/lesson-plans/[lessonId] → LessonPlanView (centre-scoped)

**Related files:**
- `app/api/v1/lesson-plans/[lessonId]/route.ts`
- `components/curriculum/LessonPlanView.tsx`
- `components/tutoring/PlanSessionForm.tsx`
- `components/tutoring/TutorConsole.tsx`

---

**Step 6** — `components/curriculum/LessonPlanView.tsx`

> One view of a lesson plan for staff (Skill Map step, planner and console side panel); prints cleanly.

**Data flow:** LessonPlan (resolved for the centre by the caller) → sections in teaching order, worked answers shown (staff only, centre-scoped)

**Related files:**
- `lib/curriculum/lesson-plan.ts`
- `components/curriculum/LessonPlanButton.tsx`
- `app/dashboard/tutor/skill-map/page.tsx`

---

**Step 7** — `components/tutoring/PlanSessionForm.tsx`

> Library: a lesson with a plan offers "Plan" (LessonPlanButton side panel).

**Data flow:** this form → POST /api/academic/sessions/manage (startLocal in centre time) → session plan page (centre-scoped)

**Related files:**
- `app/api/academic/sessions/manage/route.ts`
- `app/dashboard/tutor/planner/page.tsx`
- `components/tutoring/GroupSizeWarning.tsx`
- `lib/tutoring/session-views.ts (previewPlans / planLanes — same rules as the server)`
- `lib/tutoring/booking-conflicts.ts (overlaps — same rule as the server)`

---

**Step 8** — `components/tutoring/TutorConsole.tsx`

> Focus panel: "Plan" opens the lesson plan of each level lesson in the student's plan (LessonPlanButton).

**Data flow:** console page props → POST visits, PATCH help-requests, POST tutor-notes, PUT session status, POST reopen,

**Related files:**
- `lib/tutoring/console.ts`
- `components/tutoring/ConsoleParts.tsx`
- `app/dashboard/tutor/sessions/[id]/live/page.tsx`
- `components/tutoring/PlanEditor.tsx`

---

### 🔌 Router Layer

**Step 9** — `app/api/v1/lesson-plans/[lessonId]/route.ts`

> The lesson plan for staff: the lesson the caller's centre uses (its own copy wins) and its plan.

**Data flow:** auth() (staff) → AgeAssessmentLesson by id (own centre or platform) → effectivePlanLessons → { lessonId, title, stepCode, plan, passage } (centre-scoped)

**Related files:**
- `lib/curriculum/lesson-plan-db.ts`
- `components/curriculum/LessonPlanButton.tsx`

---

### ⚙️ Service Layer

**Step 10** — `lib/curriculum/lesson-plan-db.ts`

> Loads the lesson a centre uses in place of platform lessons (its own copy wins) with its plan.

**Data flow:** AgeAssessmentLesson (visibleCurriculum(centre) → resolveLessons) → lessonPlanOf → GET /api/v1/lesson-plans/[lessonId], tutor Skill Map (centre-scoped)

**Related files:**
- `lib/curriculum/lesson-plan.ts`
- `lib/academic/curriculum.ts`
- `app/api/v1/lesson-plans/[lessonId]/route.ts`
- `app/dashboard/tutor/skill-map/page.tsx`

---

### 🏛 Domain Layer

**Step 11** — `lib/curriculum/lesson-plan.ts`

> One LessonPlan shape for every level lesson: validated, stored in AgeAssessmentLesson.contentData.lessonPlan; platform plans live in code.

**Data flow:** lib/curriculum/plans (platform, global) or contentData.lessonPlan (centre copy, centre-scoped) → parseLessonPlan / lessonPlanOf → seed, tutor plan view, student lesson (studentView)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `prisma/seed-curriculum.ts`
- `lib/academic/curriculum.ts`

---

**Step 12** — `lib/curriculum/paper-pack.ts`

> The paper lesson pack's worksheet (LP-4): three tiers from the plan's practice and the step's questions.

**Data flow:** LessonPlan (resolved for the centre) + StepDef.items(variant) → packWorksheet → LessonPackView (global)

**Related files:**
- `lib/curriculum/lesson-plan.ts`
- `lib/curriculum/skill-map.ts`
- `components/curriculum/LessonPackView.tsx`

---

**Step 13** — `lib/curriculum/plans/english-1.ts`

> Year 1 English lesson plans (LP-6), one per Skill Map step, written for AetherLearn.

**Data flow:** ENGLISH_1_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/english.ts`

---

**Step 14** — `lib/curriculum/plans/english-2.ts`

> Year 2 English lesson plans (LP-7), one per Skill Map step, written for AetherLearn.

**Data flow:** ENGLISH_2_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/english.ts`

---

**Step 15** — `lib/curriculum/plans/english-4.ts`

> Year 4 English lesson plans (LP-9), one per Skill Map step, written for AetherLearn.

**Data flow:** ENGLISH_4_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/english.ts`

---

**Step 16** — `lib/curriculum/plans/english-5.ts`

> Year 5 English lesson plans (LP-10), one per Skill Map step, written for AetherLearn.

**Data flow:** ENGLISH_5_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/english.ts`

---

**Step 17** — `lib/curriculum/plans/english-6.ts`

> Year 6 English lesson plans (LP-11), one per Skill Map step, written for AetherLearn.

**Data flow:** ENGLISH_6_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/english.ts`

---

**Step 18** — `lib/curriculum/plans/index.ts`

> Every platform lesson plan, keyed by Skill Map step code.

**Data flow:** plans/<subject>-<year>.ts → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/lesson-plan.ts`
- `prisma/seed-curriculum.ts`

---

**Step 19** — `lib/curriculum/plans/maths-1.ts`

> Year 1 Mathematics lesson plans (LP-6), one per Skill Map step, written for AetherLearn.

**Data flow:** MATHS_1_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/maths.ts`

---

**Step 20** — `lib/curriculum/plans/maths-2.ts`

> Year 2 Mathematics lesson plans (LP-7), one per Skill Map step, written for AetherLearn.

**Data flow:** MATHS_2_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/maths.ts`

---

**Step 21** — `lib/curriculum/plans/maths-4.ts`

> Year 4 Mathematics lesson plans (LP-9), one per Skill Map step, written for AetherLearn.

**Data flow:** MATHS_4_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/maths.ts`

---

**Step 22** — `lib/curriculum/plans/maths-5.ts`

> Year 5 Mathematics lesson plans (LP-10), one per Skill Map step, written for AetherLearn.

**Data flow:** MATHS_5_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/maths.ts`

---

**Step 23** — `lib/curriculum/plans/maths-6.ts`

> Year 6 Mathematics lesson plans (LP-11), one per Skill Map step, written for AetherLearn.

**Data flow:** MATHS_6_PLANS → PLATFORM_PLANS → lessonPlanOf (platform lessons), seed contentData (global)

**Related files:**
- `lib/curriculum/plans/index.ts`
- `lib/curriculum/maths.ts`

---

### 🌱 Seed Layer

**Step 24** — `prisma/seed-curriculum.ts`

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

**Step 25** — `tests/api/lesson-plan-content.test.ts`

> LP-6: checks on platform lesson plan content. The general rules run on every plan in

**Data flow:** tests → PLATFORM_PLANS (lib/curriculum/plans) · studentView · step Quick Checks (global)

---

**Step 26** — `tests/api/lesson-plan-view.test.ts`

> LP-2: the lesson plan for the tutor (route, centre copy, view).

**Data flow:** tests → GET /api/v1/lesson-plans/[lessonId] · effectivePlanLessons · LessonPlanView (centre-scoped)

---

**Step 27** — `tests/api/lesson-plan.test.ts`

> LP-1: one LessonPlan shape, validated, stored in AgeAssessmentLesson.contentData; platform plans in code.

**Data flow:** tests → parseLessonPlan / studentView / lessonPlanOf / withPlan / platformPlanErrors / skillLessons (global)

---

**Step 28** — `tests/api/paper-pack.test.ts`

> LP-4: the paper lesson pack (worksheet in three tiers, answer key, tutor plan) and who may print the answers.

**Data flow:** tests → packWorksheet · LessonPackView · Skill Map page (pack=) (global)

**Related files:**
- `lib/curriculum/paper-pack.ts`
- `components/curriculum/LessonPackView.tsx`
- `app/dashboard/tutor/skill-map/page.tsx`

---
