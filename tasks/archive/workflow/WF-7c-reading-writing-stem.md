# WF-7c: Reading, Writing and STEM level lessons in the seed

**Goal**
- After WF-7b, English, Mathematics and Science have platform level lessons at every assessment age 5–13; STEM, Reading
  and Writing have none, so a student placed in them plans no lesson or exercise and the planner only flags it
  ("No Reading lessons at 10.01 · Year 5…"). Seed real content for all three, following the WF-7b pattern

**Changes**
- `prisma/seed-level-exercises.ts`: `READING`, `WRITING` and `STEM` content in the same three bands as Science
  (Foundation–Year 2 = ages 5–7, Years 3–5 = 8–10, Years 6–8 = 11–13), applied to every age in the band
  - Reading: 6 lessons per band, from letter sounds, blending, digraphs and story parts (F–2) through word parts,
    fluency, vocabulary in context, main idea, inference, fact and opinion (3–5) to word roots, skimming and scanning,
    figurative language, inference with evidence, author's purpose and point of view, reliable sources and bias (6–8).
    Short passages sit in the question text where needed. Australian Curriculum English (literacy) in spirit;
    `curriculumCode` left empty as in WF-7b
  - Writing: 6 lessons per band, from capital letters, full stops, nouns and verbs, spelling, recounts and joining words
    (F–2) through paragraphs, narrative structure, persuasive writing, speech marks and commas, tense and agreement,
    proofreading (3–5) to complex sentences, persuasive essays, information texts, semicolons and colons, show-don't-tell
    and editing for cohesion (6–8). Each lesson names its written task; the lesson description says the main task is a
    written piece marked by the tutor, and the auto-graded check covers the mechanics only
  - STEM: WF-7b decided STEM is project work with no level sequence, so it gets 4 project lessons per band (not 6), each
    combining science, maths and design thinking (cup towers, foil boats, bean growth, ramps; paper bridge, water filter,
    insulated ice box, balloon car; truss bridge, solar oven, parachute, smart garden sensor). Each has a project brief
    in the description, objectives and a 3-question check on the concepts (including the maths of its measurements)
  - The Science helper is generalised: `contentLessons(subject, age)`, `CONTENT_SUBJECTS`, `lessonDescription(…)`;
    `levelExercises` takes the new subjects; one shared check builder rotates the correct option's position
- `prisma/seed.ts`: the WF-7b Science loop runs over `CONTENT_SUBJECTS` (Science, Reading, Writing, STEM), and their
  exercises are seeded with the English and Maths ones. Totals: 9 ages × (6 English + 6 Maths + 6 Science + 6 Reading
  + 6 Writing + 4 STEM) = 306 platform lessons, one exercise each
- Not changed: the planner (`noLessonWarning`) still flags any subject a centre leaves without lessons

**Tests** (`tests/api/seed-level-exercises.test.ts`, `tests/db/assessment-phase3.test.ts`)
- Negative: answering every question with a wrong option scores 0 (every Reading, Writing and STEM exercise); a lesson
  description for a subject other than Writing does not claim tutor marking
- Positive: every age 5–13 has 6 Reading and 6 Writing lessons and 4 STEM projects, each with a title, strand and
  objectives; every exercise grades full marks with its own key; the key points at the option the content lists as
  correct; students never see the key; Writing descriptions say the main task is a written piece marked by the tutor;
  STEM descriptions carry the project brief
- Edge: options are distinct per question; the correct answer is not always the first option (per subject); bands
  give the same lessons within a band and different lessons across bands; question and title text is unique within a
  subject band (no copy-paste duplicates); the lesson count assertion moves from 162 to 306
