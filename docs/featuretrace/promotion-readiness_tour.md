# FeatureTrace Tour: `promotion-readiness`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:promotion-readiness` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/lesson-progress.test.ts`, `tests/api/lesson-progress.test.ts, tests/api/promotion-readiness-db.test.ts`, `tests/api/promotion-readiness.test.ts`, `tests/api/recount-lesson-progress.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### ⚙️ Service Layer

**Step 1** — `lib/academic/promotion-readiness-db.ts`

> DB side: the lessons each level has for a centre (centre rows replace platform rows), and

**Data flow:** AgeAssessmentLesson (visibleCurriculum + resolveLessons) + AgeLessonCompletion + masteryRulesFor → lesson numbers / counts (centre-scoped)

**Related files:**
- `lib/academic/promotion-readiness.ts, lib/academic/curriculum.ts, lib/tutoring/mastery-rules-db.ts`

---

### 🏛 Domain Layer

**Step 2** — `lib/academic/lesson-progress.ts`

> After a level lesson is marked: recount the level's mastered lessons and flag readiness for promotion.

**Data flow:** lesson-completions route / assessor release (lib/marking/load.ts) / wrap-up Advance → refreshLessonProgress

**Related files:**
- `app/api/v1/student-placements/[id]/lesson-completions/route.ts`
- `lib/marking/load.ts`
- `lib/academic/promotion-readiness.ts`
- `lib/academic/promotion-readiness-db.ts`

---

**Step 3** — `lib/academic/promotion-readiness.ts`

> R2-1: the one rule for "ready for the level test": every lesson the level has (for that

**Data flow:** lib/academic/promotion-readiness-db.ts (lessons + completions, centre-scoped) → isMastered / levelProgress

**Related files:**
- `lib/academic/promotion-readiness-db.ts`
- `lib/academic/lesson-progress.ts`
- `lib/tutoring/mastery-rules.ts`

---

### 📜 Script Layer

**Step 4** — `scripts/recountLessonProgress.ts`

> One-off after the R2-1 deploy (safe to re-run): recount every open placement on the new rule.

**Data flow:** deploy → recountLessonProgress() → each ACTIVE / PROMOTION_PENDING placement → refreshLessonProgress (global: every centre)

**Related files:**
- `lib/academic/lesson-progress.ts`

---
