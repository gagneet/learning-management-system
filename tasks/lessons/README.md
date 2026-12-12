# Lessons: real lesson plans, online lessons and paper packs, Years 1–6 (planned 2026-12-10)

Goal: every Year 1–6 lesson in English and Mathematics (and the STEM and Science lessons for the same years) has something
to teach from, not only something to check. A tutor gets a lesson plan; a student gets an online lesson before the Quick
Check; both can print a paper pack. Platform content is written once; a centre's supervisor or centre admin copies a lesson
and changes it for their centre, and can write new ones.

Replaces CUR-14 in [tasks/curriculum/](../curriculum/README.md). Design of the Skill Map: `docs/curriculum/README.md`.
Featuretrace tag: `lesson-plans` (new). Names: add any new name to `lib/curriculum/terms.ts` (`TERMS`), never hard-code.

## What exists (checked 2026-12-10)

- Years 1–6 already have 84 Skill Map steps: 6 English and 8 Mathematics per year (`lib/curriculum/english.ts`, `maths.ts`).
  Each is a level lesson (`AgeAssessmentLesson.skillStepId`) with a four-question Quick Check, a hint and a worked solution
  per question, and a printable Practice Sheet (CUR-11).
- Science, Reading and Writing have 6 lessons per band and STEM 5 projects per band (`prisma/seed-level-exercises.ts`). CUR-12
  makes each a Skill Map step with v9.0 codes (`lib/curriculum/bands.ts`, codes such as `SC-BIO-FA`); their plans are keyed
  by those step codes and fit 45 minutes.
- `AgeAssessmentLesson.contentData` (Json, nullable) is unused by the screens. `POST /api/v1/assessment-levels/[id]/lessons`
  already writes centre-authored lessons, which supersede the platform lesson with the same key for that centre
  (`lib/academic/curriculum.ts`).
- `components/exercises/player/ReadAloudButton.tsx` reads text aloud with the browser's speech synthesis.

Missing: the teaching. There is no plan, no explanation or worked example for the student, and no paper pack beyond the
Practice Sheet.

## Slices

| Slice | What | Kind | Depends on | Status |
|---|---|---|---|---|
| [LP-1](../archive/lessons/LP-1-plan-format.md) | One `LessonPlan` shape, validated, stored in `contentData`; platform plans in code next to the steps | Model | — | Done (2.3.0, PR #149) |
| [LP-2](../archive/lessons/LP-2-tutor-view.md) | The plan for the tutor: Skill Map step page, planner, live console | UI | LP-1 | Done (2.3.0, PR #154) |
| [LP-3](../archive/lessons/LP-3-student-lesson.md) | The online lesson for the student: Learn → See it → Try one → Quick Check, by age band | UI | LP-1 | Done (PR #169) |
| [LP-4](../archive/lessons/LP-4-paper-pack.md) | Paper lesson pack: worksheet in three tiers, answer key, tutor plan on one page | UI | LP-1 | Done (PR #172) |
| [LP-5](../archive/lessons/LP-5-centre-editing.md) | Copy, edit and write lessons for a centre (supervisor, centre admin; tutors suggest) | Feature | LP-1 | Done (2.7.0) |
| [LP-6](../archive/lessons/LP-6-content-year-1.md) | Content: Year 1, English 6 + Mathematics 8 lessons | Content | LP-1 | Done (2.3.0, PR #160) |
| [LP-7](../archive/lessons/LP-7-content-year-2.md) | Content: Year 2, English 6 + Mathematics 8 lessons | Content | LP-1 | Done (PR #163) |
| [LP-8](../archive/lessons/LP-8-content-year-3.md) | Content: Year 3, English 6 + Mathematics 8 lessons | Content | LP-1 | Done (PR #166) |
| [LP-9](../archive/lessons/LP-9-content-year-4.md) | Content: Year 4, English 6 + Mathematics 8 lessons | Content | LP-1 | Done (PR #164) |
| [LP-10](../archive/lessons/LP-10-content-year-5.md) | Content: Year 5, English 6 + Mathematics 8 lessons | Content | LP-1 | Done (PR #168) |
| [LP-11](../archive/lessons/LP-11-content-year-6.md) | Content: Year 6, English 6 + Mathematics 8 lessons | Content | LP-1 | Done (PR #165) |
| [LP-12](LP-12-stem-science.md) | Content: STEM and Science, Foundation–Year 2 and Years 3–5 bands (+ Year 6 from the 6–8 band) | Content | LP-1, CUR-12 | Todo |
| LP-13 | Content: Reading and Writing, the same bands as LP-12 | Content | LP-1, CUR-12 | Todo |
| [LP-14](../archive/lessons/LP-14-english-practice-bank.md) | English practice bank apart from the Quick Check, for the lesson pack and Practice Sheet | Content + UI | LP-4 | Done (2.7.0) |
| [LP-15](../archive/lessons/LP-15-suggestion-follow-ups.md) | Lesson suggestions: notify leaders and the tutor; a tutor lists their own | UI | LP-5 | Done (2.8.0) |
| [LP-16](LP-16-english-check-papers.md) | English Starting Point and Level Test questions apart from the Quick Check | Content | LP-14 | Todo |

LP-7 to LP-11 follow LP-6's file exactly, with the year changed; they get their own file when started.

Order: LP-1 → LP-2 → LP-6 (one year end to end, so a teacher can review the format on real content) → LP-3 → LP-4 →
LP-5 → LP-7 … LP-11 → CUR-12 → LP-12, LP-13. Platform work is about 5 PRs; content about 8.

## Decisions (settled 2026-12-10, see `../DECISIONS-2026-12-10.md`)

1. **Who may edit.** Proposal: supervisors and centre admins edit their centre's copy; tutors send a suggestion that a
   supervisor accepts (same pattern as approvals). Alternative: tutors edit directly.
2. **Teacher review.** All platform content is written by the developer and needs a qualified teacher's review (CUR-2 and
   CUR-3 are still waiting). Proposal: each content PR ships with a review checklist; content is live once merged, and a
   lesson the teacher changes is fixed in a follow-up PR.
3. **Paper first or screen first** for Years 1–2. Proposal: both from the same plan; the paper pack is the default for
   Foundation–Year 2 in tutor-led groups.

## Rules for content

- Original writing only. Align to the Australian Curriculum v9.0 by code (`lib/curriculum/ac9.ts`) and show
  `AC9_ATTRIBUTION` wherever a description is shown. Do not copy any publisher's or centre's material.
- Australian English and Australian contexts (dollars and cents, metric units, local animals and places, no US spelling).
- Answer-key fields (`hint`, `explanation`, worked answers, the answer key of a paper pack) never reach a student before
  they are earned: strip them with `publicQuestions()` or an equivalent for the plan.
