# FeatureTrace Tour: `skill-map`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:skill-map` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/seed-curriculum.test.ts`, `tests/api/seed-level-exercises.test.ts`, `tests/api/seed-skill-tutors.test.ts`, `tests/api/skill-checks.test.ts`, `tests/api/skill-map-bands.test.ts`, `tests/api/skill-map-note.test.ts`, `tests/api/skill-map.test.ts`, `tests/api/skill-steps.test.ts` |
| Files in chain | 26 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/admin/courses/page.tsx`

> AUD-ui-7: a note above the list says English and Maths F–10 are in the Skill Map, with a link.

**Data flow:** searchParams → parseListParams(ADMIN_COURSES_SPEC) → adminCoursesWhere (centre) → list

**Related files:**
- `components/curriculum/SkillMapNote.tsx, lib/list-specs.ts, components/list/*, components/templates/ListPage.tsx`

---

**Step 2** — `app/admin/skill-map/StepEditor.tsx`

> Platform admin's inline editor for one step: title, goal, curriculum codes, on/off.

**Data flow:** form → PATCH /api/v1/skill-steps/[code] → router.refresh() (global)

**Related files:**
- `app/api/v1/skill-steps/[code]/route.ts`

---

**Step 3** — `app/admin/skill-map/page.tsx`

> Platform admin's Skill Map: every step by subject and year, with its wording, codes and on/off switch to edit.

**Data flow:** auth() (SUPER_ADMIN) → effectiveSteps → StepEditor per step → PATCH /api/v1/skill-steps/[code] (global)

**Related files:**
- `lib/curriculum/step-store.ts`
- `app/admin/skill-map/StepEditor.tsx`

---

**Step 4** — `app/dashboard/tutor/skill-map/page.tsx`

> Tutor Skill Map: browse every step by subject and year, open its Quick Check with worked answers, and print Practice Sheets, Starting Point Checks and Level Tests.

**Data flow:** auth() → effectiveSteps (code steps with the admin's stored wording; global platform content, no centre data) → step cards, one paper or one Practice Sheet

**Related files:**
- `lib/curriculum/index.ts`
- `lib/curriculum/papers.ts`
- `lib/curriculum/ac9.ts`

---

**Step 5** — `app/dashboard/tutor/students/[studentId]/checks/ListenInForm.tsx`

> Listen-in Check: the tutor taps each item right or not yet while the student answers aloud.

**Data flow:** prompts → taps → POST /api/v1/skill-checks (kind LISTEN_IN) → score and the step to teach (centre-scoped)

**Related files:**
- `app/api/v1/skill-checks/route.ts`
- `lib/curriculum/listen-in.ts`

---

**Step 6** — `app/dashboard/tutor/students/[studentId]/checks/StartingPointForm.tsx`

> Starting Point Check on screen: the student answers, the server marks, the tutor may place from the result.

**Data flow:** questions (no key) → answers → POST /api/v1/skill-checks → score, steps to teach first, start year → optional second POST with place (centre-scoped)

**Related files:**
- `app/api/v1/skill-checks/route.ts`
- `app/dashboard/tutor/students/[studentId]/checks/page.tsx`

---

**Step 7** — `app/dashboard/tutor/students/[studentId]/checks/page.tsx`

> A student's checks: give a Starting Point Check or Listen-in Check on screen, see past results.

**Data flow:** auth() → student (centre + tutor guard) → SkillCheckResult list, or one check's questions with the key removed → forms POST /api/v1/skill-checks (centre-scoped)

**Related files:**
- `app/api/v1/skill-checks/route.ts`
- `lib/curriculum/papers.ts`
- `lib/curriculum/listen-in.ts`

---

**Step 8** — `components/curriculum/SkillMapNote.tsx`

> AUD-ui-7: All Courses says English and Maths F–10 live in the Skill Map, not in courses, and links there.

**Data flow:** session role → which Skill Map page the role can open (/admin/skill-map super admin, /dashboard/tutor/skill-map other staff) (global)

**Related files:**
- `app/admin/courses/page.tsx`
- `app/admin/skill-map/page.tsx`
- `app/dashboard/tutor/skill-map/page.tsx`

---

### 🔌 Router Layer

**Step 9** — `app/api/v1/skill-checks/route.ts`

> Record a Starting Point Check or Listen-in Check for a student, and optionally place them from it.

**Data flow:** tutor check forms → POST /api/v1/skill-checks → gradeCheck → SkillCheckResult (+ placeFromCheck) → audit (centre-scoped; centre from the student, never the body)

**Related files:**
- `lib/curriculum/check-results.ts`
- `app/dashboard/tutor/students/[studentId]/checks/page.tsx`

---

**Step 10** — `app/api/v1/skill-steps/[code]/route.ts`

> Platform admin edits a step's title, goal, curriculum codes or on/off switch.

**Data flow:** admin Skill Map → PATCH /api/v1/skill-steps/[code] → validateStepEdit → SkillStep (+ the platform lessons' titles) → audit (global; SUPER_ADMIN only)

**Related files:**
- `lib/curriculum/step-store.ts`
- `app/admin/skill-map/page.tsx`

---

### ⚙️ Service Layer

**Step 11** — `lib/curriculum/check-results.ts`

> Saving a Starting Point Check or Listen-in Check sitting, and placing a student from one.

**Data flow:** POST /api/v1/skill-checks → gradeCheck (papers / listen-in) → SkillCheckResult; placeFromCheck → StudentAgeAssessment + AgeAssessmentHistory (centre-scoped)

**Related files:**
- `app/api/v1/skill-checks/route.ts`
- `lib/curriculum/papers.ts`
- `lib/curriculum/listen-in.ts`

---

**Step 12** — `lib/curriculum/step-store.ts`

> Steps as edited by the platform admin: the code-defined step with its stored title, goal, codes and on/off switch.

**Data flow:** SkillStep rows (title, goal, curriculumCodes, isActive) over lib/curriculum steps → tutor Skill Map, admin Skill Map; validateStepEdit ← PATCH /api/v1/skill-steps/[code] (global)

**Related files:**
- `app/api/v1/skill-steps/[code]/route.ts`
- `app/admin/skill-map/page.tsx`
- `app/dashboard/tutor/skill-map/page.tsx`

---

### 🏛 Domain Layer

**Step 13** — `lib/curriculum/ac9.ts`

> Official Australian Curriculum v9.0 content descriptions, by code.

**Data flow:** ac9-content.json → describeCode / isKnownCode / codeSpan → skill map data, tutor Skill Map page (global)

**Related files:**
- `lib/curriculum/ac9-content.json`
- `lib/curriculum/skill-map.ts`

---

**Step 14** — `lib/curriculum/bands.ts`

> CUR-12: Science, Reading, Writing and STEM steps, one per band lesson, with their v9.0 codes.

**Data flow:** BAND_MAP (topic + codes per band lesson) → BAND_STEPS / bandStepFor → seed (SkillStep, AgeAssessmentLesson.skillStepId), platformPlanErrors (global)

**Related files:**
- `prisma/seed-level-exercises.ts`
- `prisma/seed-curriculum.ts`
- `lib/curriculum/ac9.ts`
- `lib/curriculum/lesson-plan.ts`

---

**Step 15** — `lib/curriculum/english.ts`

> English F–10 Skill Map: strands, topics and steps with authored questions and explanations.

**Data flow:** ENGLISH_STEPS → stepsFor / stepExercise → seed (level lessons, exercises), papers, tutor Skill Map page (global)

**Related files:**
- `lib/curriculum/skill-map.ts`
- `lib/curriculum/ac9.ts`
- `prisma/seed-curriculum.ts`

---

**Step 16** — `lib/curriculum/index.ts`

> The whole Skill Map in one place: every subject's strands, topics and steps.

**Data flow:** maths.ts + english.ts → SKILL_MAP / ALL_STEPS → seed, papers, tutor Skill Map page (global)

**Related files:**
- `lib/curriculum/maths.ts`
- `lib/curriculum/english.ts`
- `lib/curriculum/papers.ts`

---

**Step 17** — `lib/curriculum/listen-in.ts`

> Listen-in Checks: short lists a student reads or answers aloud while the tutor taps right or wrong.

**Data flow:** LISTEN_IN_CHECKS → tutor check page → scoreListenIn → SkillCheckResult (global content, centre-scoped results)

**Related files:**
- `lib/curriculum/check-results.ts`
- `app/dashboard/tutor/students/[studentId]/checks/ListenInForm.tsx`

---

**Step 18** — `lib/curriculum/maths.ts`

> Mathematics F–10 Skill Map: strands, topics and steps with generated questions and worked solutions.

**Data flow:** MATHS_STEPS → stepsFor / stepExercise → seed (level lessons, exercises), papers, tutor Skill Map page (global)

**Related files:**
- `lib/curriculum/skill-map.ts`
- `lib/curriculum/ac9.ts`
- `prisma/seed-curriculum.ts`

---

**Step 19** — `lib/curriculum/papers.ts`

> Papers built from the Skill Map: Starting Point Checks (two forms) and Level Tests, and how a check is scored.

**Data flow:** ALL_STEPS → startingPointCheck / levelTest → seed (StartingPointCheck, AgePromotionTest); scoreStartingPoint ← tutor's marks (global)

**Related files:**
- `lib/curriculum/index.ts`
- `prisma/seed-curriculum.ts`

---

**Step 20** — `lib/curriculum/skill-map.ts`

> Shapes and pure helpers for the Skill Map (strand → topic → step) and its questions.

**Data flow:** maths.ts / english.ts step lists → stepsFor / ladder / stepExercise → seed, papers, tutor Skill Map page (global)

**Related files:**
- `lib/curriculum/maths.ts`
- `lib/curriculum/english.ts`
- `lib/curriculum/papers.ts`
- `prisma/seed-curriculum.ts`

---

### 🔧 Config Layer

**Step 21** — `lib/curriculum/terms.ts`

> AetherLearn's own names for curriculum things: one place to rename them.

**Data flow:** TERMS / code builders → skill map data, seed, tutor Skill Map page (global)

**Related files:**
- `lib/curriculum/skill-map.ts`
- `docs/curriculum/nomenclature.md`

---

### 🌱 Seed Layer

**Step 22** — `prisma/seed-curriculum.ts`

> Seeds the Skill Map, its level lessons and exercises, Starting Point Checks and Level Tests.

**Data flow:** lib/curriculum (steps, papers, plans) → seedTree (English, Maths; band steps via seed-level-exercises) → SkillNode, SkillStep, StartingPointCheck, AgePromotionTest; skillLessons / skillExercise → prisma/seed.ts → AgeAssessmentLesson (centreId NULL, contentData.lessonPlan) + Exercise (global)

**Related files:**
- `prisma/seed.ts`
- `lib/curriculum/bands.ts`
- `prisma/seed-level-exercises.ts`
- `lib/curriculum/index.ts`
- `lib/curriculum/papers.ts`

---

**Step 23** — `prisma/seed-level-exercises.ts`

> CUR-12: bandStepRows / seedBandSteps give each band lesson its Skill Map step (titles from here, codes from lib/curriculum/bands.ts).

**Data flow:** prisma/seed.ts → AgeAssessmentLesson (centreId NULL, skillStepId) + Exercise → planner lesson library; BAND_STEPS + lessons here → SkillNode, SkillStep (global)

**Related files:**
- `prisma/seed.ts`
- `lib/curriculum/bands.ts`
- `prisma/seed-curriculum.ts`
- `app/dashboard/tutor/planner/page.tsx`

---

**Step 24** — `prisma/seed-skill-tutors.ts`

> Demo intake for the Skill Map: a Mathematics tutor and an English tutor, eleven students from Foundation to Year 10, their Starting Point and Listen-in results, placements and weekly groups.

**Data flow:** prisma/seed.ts → seedSkillTutors → User (2 tutors, 11 students) + SkillCheckResult + StudentAgeAssessment (via placeFromCheck) + Session/StudentSessionEnrollment (centre-scoped)

**Related files:**
- `prisma/seed.ts`
- `lib/curriculum/check-results.ts`
- `lib/demo-accounts.ts`

---

### 🧪 Test Layer

**Step 25** — `tests/api/skill-map-bands.test.ts`

> CUR-12: Science, Reading, Writing and STEM band lessons as Skill Map steps with v9.0 codes.

**Data flow:** tests → BAND_STEPS / bandStepFor / bandCodeProblem / codeSpan / bandStepRows / platformPlanErrors (global)

**Related files:**
- `lib/curriculum/bands.ts`
- `prisma/seed-level-exercises.ts`

---

**Step 26** — `tests/api/skill-map-note.test.ts`

> AUD-ui-7: All Courses says English and Maths F–10 live in the Skill Map, linked for the roles that can open it.

**Related files:**
- `components/curriculum/SkillMapNote.tsx`
- `app/admin/courses/page.tsx`

---
