# LP-2 The lesson plan for the tutor

**Status (2026-12-10):** Done (2.3.0, PR #154) (on LP-1, PR #149).

## Goal
A tutor can read and teach from a lesson's plan where they already work: the Skill Map step page, the planner when a
lesson is added to a student's plan, and the live session console beside that student's work.

## Scope
- `app/dashboard/tutor/skill-map/…` step view: a **Lesson plan** section (objective, success criteria, timings, warm-up,
  teach with worked examples, guided, independent, fast-finisher, support, resources), then the existing Quick Check.
- Planner and console: a "Plan" link on a plan item whose level lesson has a plan; opens the same component in a side panel.
- `components/curriculum/LessonPlanView.tsx` (one component for all three places; print-friendly CSS).
- Staff only. Centre scoping: the plan shown is the centre's resolved lesson (LP-1).
- Built: `GET /api/v1/lesson-plans/[lessonId]` feeds the side panel (`components/curriculum/LessonPlanButton.tsx`, a
  native `<dialog>`); `lib/curriculum/lesson-plan-db.ts` (`effectivePlanLessons`) resolves the centre copy for the route
  and the Skill Map. The console shows one **Plan** per level lesson in the focused student's plan (not per item). The
  Skill Map also has **Lesson plan to print** (`?plan=<code>`).

## Acceptance
- Every Year 1–6 step with a plan shows it in all three places; a step without one shows nothing new (no empty box).
- The worked examples show their answers to staff.

## Tests
- Negative: a student or parent cannot fetch the tutor plan (403); a tutor of centre A never sees centre B's copy.
- Positive: plan rendered from the platform lesson; the centre copy replaces it for that centre.
- Edge: plan with no fast-finisher or support; very long resource list; print view keeps worked examples on one page.
