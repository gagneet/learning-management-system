# FeatureTrace Tour: `exercise-item-check`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:exercise-item-check` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Tables | `ExerciseAttempt (firstTry: the first verdict per question; itemSupport: wrong tries and "answer shown" per question, R2-8)` |
| Test files | `tests/api/exercise-grading.test.ts, tests/api/exercise-support.test.ts`, `tests/api/exercise-grading.test.ts, tests/api/lesson-player.test.ts`, `tests/api/exercise-ownership.test.ts`, `tests/api/lesson-player.test.ts`, `tests/api/lesson-player.test.ts, tests/api/wcag-media-motion.test.ts (no aria-pressed: the name already says Stop)` |
| Files in chain | 14 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/LessonDetailClient.tsx`

> Level lesson in the lesson-player frame (design: Student Lesson Player).

**Data flow:** page → LessonDetailClient → POST /api/v1/student-placements/[id]/lesson-completions (status flow); practice → /dashboard/student/exercises/[id] (centre-scoped)

**Related files:**
- `components/exercises/player/PlayerHeader.tsx`
- `components/exercises/player/parts.tsx`

---

**Step 2** — `app/dashboard/student/assessment/[placementId]/lesson/[lessonId]/page.tsx`

> Level lesson in the lesson-player frame: the lesson, its practice exercises, its status flow.

**Data flow:** placement (own) → lesson (effective for centre) → its active exercises + own handed-in attempts → LessonDetailClient (centre-scoped)

**Related files:**
- `components/exercises/player/PlayerHeader.tsx`
- `app/dashboard/student/lessons/[lessonId]/page.tsx (LP-3: "Learn the lesson")`
- `app/api/v1/student-placements/[id]/lesson-completions/route.ts`

---

**Step 3** — `app/dashboard/student/exercises/[id]/page.tsx`

> Lesson player route: answer keys stripped by publicQuestions, items checked server-side.

**Data flow:** student → /dashboard/student/exercises/[id] → canUseExercise → ExercisePlayer (centre-scoped)

**Related files:**
- `lib/exercises.ts`

---

**Step 4** — `components/exercises/ExercisePlayer.tsx`

> Student lesson player: one question at a time, Check per item (server-graded), then hand in.

**Data flow:** page (publicQuestions) → ExercisePlayer → POST start → POST check (per item, verdict only) → POST submit (gradeAnswers)

**Related files:**
- `app/api/v1/exercises/[id]/check/route.ts`
- `app/dashboard/student/exercises/[id]/page.tsx`
- `lib/exercise-player.ts`

---

**Step 5** — `components/exercises/player/BreakPrompt.tsx`

> A calm, dismissible stretch-break prompt after ~20 minutes in the player (client timer).

**Data flow:** ExercisePlayer / LessonDetailClient → BreakPrompt (setTimeout; no motion, nothing saved)

**Related files:**
- `components/exercises/ExercisePlayer.tsx`

---

**Step 6** — `components/exercises/player/PlayerHeader.tsx`

> Lesson player header row: Save & exit, lesson path + item progress, Read aloud, Ask for help.

**Data flow:** ExercisePlayer / LessonDetailClient → PlayerHeader → ProgressSegments + ReadAloudButton

**Related files:**
- `components/exercises/player/parts.tsx`
- `components/exercises/player/ReadAloudButton.tsx`

---

**Step 7** — `components/exercises/player/ReadAloudButton.tsx`

> Read aloud (Web Speech API): reads only the question, its options and the feedback.

**Data flow:** PlayerHeader(readText) → window.speechSynthesis (browser only; hidden where unsupported)

**Related files:**
- `lib/exercise-player.ts (speechText)`

---

**Step 8** — `components/exercises/player/ToolsCard.tsx`

> Tools side panel: a scratch pad (kept for this visit only) and optional fraction strips.

**Data flow:** ExercisePlayer / LessonDetailClient → ToolsCard (local state only, nothing is saved)

**Related files:**
- `components/exercises/player/parts.tsx`

---

**Step 9** — `components/exercises/player/parts.tsx`

> Presentational parts of the lesson player (design: Student Lesson Player).

**Data flow:** ExercisePlayer / LessonDetailClient → parts (pure, no hooks)

**Related files:**
- `lib/exercise-player.ts`
- `components/exercises/ExercisePlayer.tsx`

---

### 🔌 Router Layer

**Step 10** — `app/api/v1/exercises/[id]/check/route.ts`

> Check one answer of an in-progress attempt; returns the verdict only, never the key.

**Data flow:** lesson player Check → POST /api/v1/exercises/[id]/check → checkWithSupport (gradeAnswers) → { correct, explanation?, hint?, shown? }

**Related files:**
- `lib/exercises.ts`
- `components/exercises/ExercisePlayer.tsx`

**Tables:** `ExerciseAttempt (firstTry: the first verdict per question; itemSupport: wrong tries and "answer shown" per question, R2-8)`

---

### ⚙️ Service Layer

**Step 11** — `lib/exercises.ts`

> checkOneAnswer grades one item for the player's Check button, verdict only.

**Data flow:** exercise routes/pages → EXERCISE_OWNER_SELECT → canUseExercise (centre-scoped)

**Related files:**
- `app/api/v1/exercises/[id]/route.ts`
- `app/dashboard/student/exercises/[id]/page.tsx`
- `app/api/v1/homework/route.ts`
- `app/api/v1/lessons/[lessonId]/route.ts`

---

### 🏛 Domain Layer

**Step 12** — `lib/exercise-player.ts`

> Pure helpers for the lesson player: micro-goals, progress, feedback wording, visuals.

**Data flow:** ExercisePlayer / LessonDetailClient → these helpers → player parts (client-safe, no server imports)

**Related files:**
- `components/exercises/ExercisePlayer.tsx`
- `components/exercises/player/parts.tsx`

---

### 🧪 Test Layer

**Step 13** — `tests/api/exercise-grading.test.ts`

> Grading: whole submissions and one item at a time, never leaking the key.

**Related files:**
- `lib/exercises.ts`
- `app/api/v1/exercises/[id]/check/route.ts`

---

**Step 14** — `tests/api/lesson-player.test.ts`

> The lesson player's pure parts: goals, progress, feedback wording, visuals and their markup.

**Related files:**
- `lib/exercise-player.ts`
- `components/exercises/player/parts.tsx`
- `components/exercises/player/PlayerHeader.tsx`

---
