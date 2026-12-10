# LP-12 Content: STEM and Science plans, Years 1–6

**Status (2026-12-10):** Todo. Needs LP-1 and CUR-12 (Science and STEM in the Skill Map with v9.0 codes).

## Goal
A `LessonPlan` for each Science lesson and STEM project used by Years 1–6: the Foundation–Year 2 and Years 3–5 bands, and
the Years 6–8 band for Year 6 (6 Science lessons and 5 STEM projects per band, `prisma/seed-level-exercises.ts`).

## Scope
- Science: question → predict → observe → explain, with a safe, cheap hands-on activity and the materials list.
- STEM projects: design brief, constraints, build, test, improve, share; the Mathematics or Science step each project uses
  named by code so it shows on the Skill Map.
- Safety notes are part of `support` (staff only) and printed on the tutor page of the pack (LP-4).

## Acceptance
- Every Science lesson and STEM project in the three bands has a plan that parses and carries at least one v9.0 code.

## Tests
- Negative: a plan with a hands-on activity and no materials list fails; no answer-key text in `studentView`.
- Positive: all plans parse; codes exist in the v9.0 data once CUR-12 adds Science.
- Edge: a STEM project spanning two sessions (minutes over one lesson) is split into parts, not refused.
