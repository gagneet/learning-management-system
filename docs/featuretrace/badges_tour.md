# FeatureTrace Tour: `badges`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:badges` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/badges.test.ts` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🏛 Domain Layer

**Step 1** — `lib/rewards/badges.ts`

> R2-6: the one function that awards badges. Counts the student's own records against each active

**Data flow:** lesson mark (lesson-completions route, lib/marking/load.ts release) · wrap-up · attendance (single + bulk)

**Related files:**
- `lib/config/gamification.ts (TUTORING_BADGES, BADGE_RULES)`
- `lib/gamification-settings.ts`
- `lib/academic/promotion-readiness.ts`
- `app/api/v1/student-placements/[id]/lesson-completions/route.ts`
- `lib/marking/load.ts`
- `app/api/academic/sessions/[sessionId]/wrap-up/route.ts`
- `app/api/academic/sessions/[sessionId]/attendance/route.ts`
- `app/api/academic/attendance/bulk/route.ts`
- `app/api/catchups/[id]/route.ts`

---

### 🌱 Seed Layer

**Step 2** — `prisma/seed-rewards.ts`

> R2-6 / R2-13 #8: seeded mastery points are the sum of the student's seeded point events, and

**Data flow:** seeded AgeLessonCompletion · StudentGoal · AgePromotionAttempt · TutorStar · AwardRedemption

**Related files:**
- `lib/config/gamification.ts, lib/gamification-utils.ts, lib/rewards/badges.ts`

---

### 🧪 Test Layer

**Step 3** — `tests/api/badges.test.ts`

> R2-6: one badge set for the tutoring model, awarded by awardBadgesFor where a lesson is marked,

**Related files:**
- `lib/rewards/badges.ts`
- `lib/config/gamification.ts`
- `lib/student-awards.ts`
- `components/student-awards/AwardsView.tsx`

---

**Step 4** — `tests/api/seed-points.test.ts`

> R2-13 #8: seeded mastery points equal the sum of the student's seeded point events.

**Related files:**
- `prisma/seed-rewards.ts`

---
