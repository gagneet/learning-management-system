# Curriculum: Skill Map and tutor instruments (started 2026-12-09)

Source: a review of a tutoring centre's content library (structure only; none of it is reproduced) and the Australian
Curriculum, Version 9.0. Design and names: `docs/curriculum/README.md`. Featuretrace tag: `skill-map`.

| Slice | Goal | Status |
|---|---|---|
| CUR-1 | Skill Map schema (`SkillNode`, `SkillStep`, lesson → step), names in one module, ACARA v9.0 codes as data | Done |
| CUR-2 | Mathematics F–10: 89 steps with generated Quick Checks, hints and worked solutions | Done; needs a teacher's review |
| CUR-3 | English F–10: 66 steps with authored questions, 11 reading passages | Done; needs a teacher's review |
| CUR-4 | Levels to Year 10; 5–10 lessons for every year and subject; Years 9–10 band for Science, Reading, Writing, STEM; a fifth STEM project per band | Done |
| CUR-5 | A Level Test for every level in English and Maths (R2-13 items 1 and 9; the seed side of R2-1) | Done |
| CUR-6 | Starting Point Checks, Forms A and B, with scoring and a start-below / start-here / try-above rule | Done |
| CUR-7 | Tutor Skill Map page: steps, ladders, Quick Checks with worked solutions, papers as tutor and student copies | Done |
| CUR-8 | Hints and worked solutions in the student player after wrong tries (R2-8) | Done: hint on a wrong try, worked answer when the tries run out, junk in a number box is not a try, tutor sees "answers shown" at wrap-up. Not done from R2-8: read-aloud of the hint, tries on the handed-in result screen |
| CUR-9 | Give a Starting Point Check on screen, save the sitting, set the placement from it | Done: Student → Checks. Marked on the server; places only a student with no level in that subject. Not done: a student-login sitting (today it runs on the tutor's sign-in), writing strengths and gaps into the student profile |
| CUR-10 | Listen-in Check: tutor-scored oral checks (letters, sounds, word reading, numerals, facts) | Done: nine checks for Foundation to Year 2, saved as results. Not an exercise type: they are given from Student → Checks, not planned into a session |
| CUR-11 | Practice Sheets: a printable sheet per step with its code and QR | Done: Skill Map → a step → Practice Sheet (student and answer copies). Not done: scanning the QR to file an upload against `PaperWork` |
| CUR-13 | Admin editing of steps | Done: Admin → Skill Map (platform admin): title, goal, curriculum codes, on/off; audited; the platform lesson follows. Questions, year and order stay in code; centre-authored steps are not built |
| CUR-15 | Demo intake: Teacher Mathematics and Teacher English on the login screen, eleven students (Foundation to Year 10) placed from their checks, weekly groups of five and six | Done |
| [CUR-12](../archive/curriculum/CUR-12-more-subjects.md) | Science, Reading, Writing and STEM into the Skill Map with v9.0 codes | Done (2.4.0, PR #167) |
| CUR-13b | Centre-authored steps (the platform half is CUR-13 above) | Todo |
| CUR-14 | Lesson-plan template for tutor-led classes: warm-up, activity, resources, stations, fast-finisher, paired pre and post check | Moved to [tasks/lessons/](../lessons/README.md) (LP-1 to LP-5) |

Repolens artefacts (owners, lens, generated docs, featuretrace maps) were regenerated for 2.2.1 (2026-12-10).

Known limits
- R2-1 (done in master) makes a placement ready when every active lesson of its level is mastered, so a level is now 6 English or
  8–9 Mathematics lessons and then its Level Test. Students part-way through a level on an existing database keep their completions
  for lessons that still exist; re-seeding replaces the platform lessons.
- A Level Test's numeric answers are compared as text, so only whole-number questions are used there.
- English questions are fixed, so Forms A and B share a step's four questions between them; Maths forms use different numbers.

**Decision (2026-12-09)**: re-placing a student whose earlier placement was archived (`placeFromCheck`, and
`POST /api/v1/student-placements`) keeps the original `initialAgeId`: "initial level" means the student's first-ever placement
in the subject, not the latest intake.
