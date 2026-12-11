# FeatureTrace Tour: `rewards`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:rewards` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/rewards-mastery.test.ts`, `tests/api/tutor-stars.test.ts`, `tests/api/tutor-student-scope.test.ts` |
| Files in chain | 10 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/tutoring/GiveStar.tsx`

> "Give a star" on the tutor's student page: a reason (effort, strategy, checking, helping) and an optional note.

**Data flow:** reason + note → POST /api/v1/tutor-stars (validateStar, centre-scoped, audited) → router.refresh (recognition history updates)

**Related files:**
- `lib/rewards/stars.ts`
- `app/api/v1/tutor-stars/route.ts`
- `app/dashboard/tutor/students/[studentId]/page.tsx`

---

### 🔌 Router Layer

**Step 2** — `app/api/v1/group-goals/route.ts`

> Group goals: staff set this week's shared target for a class (one per class per week).

**Data flow:** POST { classId, title, target } → GroupGoal (weekStart = this Monday) + audit (centre from session)

**Related files:**
- `lib/rewards/group-goal.ts`
- `lib/rewards/load.ts`

---

**Step 3** — `app/api/v1/tutor-stars/route.ts`

> Tutor stars: staff give one (reason + optional note), students/parents/staff read them.

**Data flow:** POST → validateStar → TutorStar (+ capped TUTOR_RECOGNITION XP when rewards are on) + audit; GET ?studentId → stars (own / child / centre staff)

**Related files:**
- `lib/rewards/stars.ts`
- `lib/rewards/load.ts`

---

### 🏛 Domain Layer

**Step 4** — `lib/rewards/group-goal.ts`

> Group goal: one shared number for a class this week ("we mastered 8 of 12 lessons"); nobody is ranked.

**Data flow:** GroupGoal (class, week, target) + lessons mastered by members this week → groupGoalProgress → student home / tutor console

**Related files:**
- `lib/rewards/load.ts`

---

**Step 5** — `lib/rewards/load.ts`

> Read side for the screens: a student's tutor stars and their class's group goal this week.

**Data flow:** TutorStar · GroupGoal + AgeLessonCompletion (mastered this week) → student home, awards, parent dashboard

**Related files:**
- `lib/rewards/stars.ts`
- `lib/rewards/group-goal.ts`

---

**Step 6** — `lib/rewards/mastery.ts`

> Pay "lesson mastered" XP once per level lesson, only at or above the mastery threshold, only when rewards are on.

**Data flow:** lesson-completions route (MARKED) / assessor release (lib/marking/load.ts) → payLessonMastery → awardXP(LESSON_MASTERED, sourceId = completion id)

**Related files:**
- `lib/config/gamification.ts`
- `lib/gamification-utils.ts`
- `lib/gamification-settings.ts`

---

**Step 7** — `lib/rewards/stars.ts`

> Tutor stars: specific recognition of effort and strategy, one tap from the console, with a reason.

**Data flow:** console "Recognise effort" chips / student page → POST /api/v1/tutor-stars → validateStar → TutorStar + XP (TUTOR_RECOGNITION, capped)

**Related files:**
- `app/api/v1/tutor-stars/route.ts`
- `lib/config/gamification.ts`

---

**Step 8** — `lib/rewards/weekly-run.ts`

> Week boundaries shared by group goals (the student weekly run itself lives in lib/student-home.ts).

**Related files:**
- `lib/rewards/load.ts`
- `app/api/v1/group-goals/route.ts`

---

### 🧪 Test Layer

**Step 9** — `tests/api/rewards-mastery.test.ts`

> Phase 6 rewards: XP only for mastery, tutor stars with a reason, a cooperative group goal, a weekly run with repair.

**Related files:**
- `lib/config/gamification.ts`
- `lib/rewards/stars.ts`
- `lib/rewards/weekly-run.ts`
- `lib/rewards/group-goal.ts`
- `app/api/v1/tutor-stars/route.ts`
- `docs/research/gamification-young-learners.md §4`

---

**Step 10** — `tests/api/tutor-stars.test.ts`

> Tutor star and group goal routes: who may give/read, centre isolation, capped XP only when rewards are on.

**Related files:**
- `app/api/v1/tutor-stars/route.ts`
- `app/api/v1/group-goals/route.ts`

---
