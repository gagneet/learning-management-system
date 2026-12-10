# LP-1 Lesson plan format

**Status (2026-12-10):** Todo.

## Goal
One typed, validated shape for a lesson plan, stored in `AgeAssessmentLesson.contentData`, so every later slice (tutor view,
student lesson, paper pack, centre editing, content) reads and writes the same thing. No new table.

## Scope
- `lib/curriculum/lesson-plan.ts` (function lens first: `.venv-repolens/bin/repolens lens --lookup contentData`):
  - `type LessonPlan = { version: 1; objective: string; successCriteria: string[]; vocabulary: { word: string; meaning: string }[];
    warmUp: Activity; teach: { explain: string; workedExamples: WorkedExample[] }; guided: Activity; independent: Activity;
    fastFinisher?: Activity; support?: string; resources: string[]; minutes: { warmUp; teach; guided; independent; check } }`.
    `Activity = { title: string; steps: string[]; questions?: QuestionRef[] }`. The exit check is the step's Quick Check, by
    reference, never copied.
  - `parseLessonPlan(json): { ok: true; plan } | { ok: false; errors: string[] }`: limits on every string (length), 1–5
    success criteria, at least one worked example, minutes add up to no more than `estimatedMinutes`.
  - `studentView(plan)`: the plan without tutor-only fields (support notes, answers in worked examples until revealed).
- Platform plans live in code beside the steps (`lib/curriculum/plans/<subject>-<year>.ts`, keyed by step code) and the seed
  writes them into `contentData` (`prisma/seed-curriculum.ts`). A plan for a code that does not exist fails the seed test.
- `effectiveLesson()` (or the existing resolver in `lib/academic/curriculum.ts`) returns the centre copy's plan when there is one.

## Acceptance
- A lesson without a plan still works everywhere it works today (plan is optional).
- `npm run seed:check`-style test: every plan in `lib/curriculum/plans/` names a real step and parses.

## Tests (`tests/api/lesson-plan.test.ts`)
- Negative: missing objective; 0 or 6 success criteria; no worked example; a string over its limit; minutes over the
  lesson's `estimatedMinutes`; unknown `version`; a plan keyed to a step code that does not exist.
- Positive: a full plan parses; `studentView` drops support notes and unrevealed answers; the seed writes the plan to the
  lesson of its step.
- Edge: `contentData` already holding other keys (videos, worksheets) is kept; a centre copy with its own plan wins over
  the platform plan; a deactivated step's plan is ignored.
