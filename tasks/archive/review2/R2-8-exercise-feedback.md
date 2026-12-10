# R2-8: Exercise feedback that helps on the second try (done: items 1–2 in 2.1.1 (CUR-8), the rest in 2.2.0, PR #138)

**Decision (2026-12-09)**: three wrong tries before the worked answer (as built in CUR-8, PR #128: `revealAfter`, fewer when a multiple-choice question would run out of options).

**Seen (Mia, 5–8, "Quick practice", 4 number questions)**
- A wrong number: "That number doesn't match. Try again." The second and third wrong tries get the same sentence. Tries are
  unlimited; the right answer is never shown and no hint appears.
- "abc" typed into a number box gets the same "That number doesn't match" — it is counted as a wrong answer, not as "type a number".
- After three wrong tries then the right one, the result is "10/10 · 100%", so the tutor and parent cannot see the struggle.

**Research**
- Feedback with hints or explanations (elaborated feedback) is generally found more effective than right/wrong alone
  (https://link.springer.com/article/10.1007/s40593-016-0129-5).
- A meta-analysis of computer-based feedback reported that plain "try again" can leave students no better off, sometimes worse,
  than no feedback: they click through options without thinking
  (https://hechingerreport.org/?p=19331, reporting Van der Kleij et al., Review of Educational Research, 2015).
- For 5–10 year-olds, a study of 999 children found gains from step-by-step tutoring feedback depended on working memory, while
  gains from multiple tries did not, and an earlier study found graduated prompts beat multiple tries overall
  (same Springer article). So: hints in small steps, short text, and a cap on blind retries.
- Multiple-try with a hint after the first wrong answer was the best of four feedback types in Attali's comparison
  (summarised in https://arxiv.org/pdf/2011.11704).

**Scope**: `lib/exercises.ts` (`gradeAnswers`, `publicQuestions`), the exercise player, the question schema (optional `hints[]`,
`explanation`), the marking view.
1. Input that is not a number is not an attempt: "Type a number, like 12."
2. Try 1 wrong → the question's first hint (or a generic strategy hint by question type). Try 2 wrong → second hint.
   Try 3 wrong → show the worked answer, mark the question "needed help", move on.
3. Record attempts per question; score stays, but the result and the tutor's marking view show "3 tries" and "answer shown".
   Answer keys still never reach the browser before the reveal (`publicQuestions()`).
4. Young band: hint can be read aloud (Atkinson font, speaker button), one sentence.

**Acceptance**
- No question shows the same message twice in a row
- A child cannot be stuck on one question for ever; the tutor sees which questions needed the answer
- The key for a question is sent only after its reveal, and only for that question
- A fully-correct-first-time run looks and scores as today

**Tests**
- Negative: non-numeric input does not increase attempts; the answer endpoint refuses a reveal before the third wrong try
- Positive: wrong, wrong, wrong → reveal, "needed help" stored, exercise can be handed in
- Edge: question with no authored hints; multiple choice with two options (reveal after one wrong); resumed exercise keeps the attempt count

**Status (CUR-8, branch `feature/skill-map-curriculum`)**: done on the server and in the player: items 1 and 2 (not-a-number is not a
try; hint, then a different message, then the worked answer), per-question tries stored in `ExerciseAttempt.itemSupport`, the key sent
only at the reveal and only for that question, and "N answers shown" on the tutor's wrap-up. Left: tries on the student's handed-in
screen and in the marking view (item 3), read-aloud of the hint (item 4), and the resumed-exercise edge test.

**Built (branch `r2-8-9-student-band`, one PR with R2-9)**
- Item 3: `triesText()` in `lib/exercises.ts` ("3 tries · answer shown"; a right answer after misses reads "N tries"; right first
  time shows nothing, so a clean run looks as before). The handed-in screen lists the questions that took tries
  (`HandedInTries` in `components/exercises/player/parts.tsx`, read from the submit response's `attempt.itemSupport`); the
  tutor's marking view shows the same words under each answer (`reviewAnswers(exercise, answers, itemSupport)`,
  `ATTEMPT_SELECT` now selects `itemSupport`, `components/exercises/AttemptReview.tsx`).
- Resume: the start route already hands back the in-progress attempt; the player now restores its tries and shown answers from
  it (`resumedSupport()`), and the check route counts on from the stored rows. Edge test in `tests/api/exercise-support.test.ts`.
- Item 4: ages 5–8 (`studentContext` tier1 on the exercise page) get a wrong-try hint cut to one sentence (`firstSentence()`),
  in Atkinson at 24 px, with a "Read the hint to me" button (`FeedbackPanel readAloud`, reusing the player's `ReadAloudButton`
  with a `label`): a native button (keyboard operable), its visible text is its accessible name; hidden where the browser has
  no speech.
- The key still reaches the browser only at the reveal: nothing new is sent before it (the result screen reads tries, not keys).
- Not done: the parent's view of tries (no parent screen shows per-question work today).
