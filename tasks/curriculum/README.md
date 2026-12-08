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
| CUR-6 | Starting Point Checks, Forms A and B, with scoring and a start-below / start-here / try-above rule | Paper, print view and scoring done; recording a student's result is CUR-9 |
| CUR-7 | Tutor Skill Map page: steps, ladders, Quick Checks with worked solutions, papers as tutor and student copies | Done |
| CUR-8 | Hints and worked solutions in the student player after wrong tries | Todo: this is R2-8; the data is now on every Skill Map question |
| CUR-9 | Give a Starting Point Check on screen, store the result per step, set the placement from it, fill strengths and gaps | Todo |
| CUR-10 | Listen-in Check: tutor-scored oral checks (letters, sounds, word reading) as an exercise type | Todo |
| CUR-11 | Practice Sheets: a printable sheet per step with its code and QR, linked to `PaperWork` | Todo |
| CUR-12 | Science, Reading, Writing and STEM into the Skill Map with v9.0 codes | Todo |
| CUR-13 | Admin editing of steps (today the map is code and seed) and centre-authored steps | Todo |
| CUR-14 | Lesson-plan template for tutor-led classes: warm-up, activity, resources, stations, fast-finisher, paired pre and post check | Todo |

Not run for this change: `repolens owners`, `repolens lens`, `repolens docs generate` and the featuretrace map regeneration
(repolens was not available where the change was made). Run them before release.

Known limits
- R2-1 (done in master) makes a placement ready when every active lesson of its level is mastered, so a level is now 6 English or
  8–9 Mathematics lessons and then its Level Test. Students part-way through a level on an existing database keep their completions
  for lessons that still exist; re-seeding replaces the platform lessons.
- A Level Test's numeric answers are compared as text, so only whole-number questions are used there.
- English questions are fixed, so Forms A and B share a step's four questions between them; Maths forms use different numbers.
