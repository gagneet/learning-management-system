# R2-6: Rewards that match what students actually do (built, PR pending, branch r2-6-rewards)

**Decision (2026-12-09)**: a badge already awarded is kept when moderation later changes the mark that earned it.

**Seen**
- All three band students: "Badges 0 of 8". The eight badges are about courses ("Complete your first course", "Early Adopter",
  "Help 5 classmates"); "First Steps: complete your first lesson (not yet)" sits beside "5 lessons mastered".
- Profile (Ava): "Rewards: Level 1 · XP 2900 · XP to next level 100". `calculateLevel(2900)` is 30; the page prints the stored
  `gamificationProfile.level`, which nothing updates, next to a computed "to next level".
- Two words for one number: "Mastery points" (Home, awards) and "XP" (profile).
- Seeded points (300 / 1,400 / 2,900) cannot be reached from the rules on the awards page with the lessons each student has.

**Cause (checked)**: badge criteria in `prisma/seed.ts` belong to the 1.x course model; nothing awards them from level lessons.
`app/dashboard/profile/page.tsx` reads the stored level. Points are seeded as round numbers.

**Research already in the repo**: `docs/research/gamification-young-learners.md` (effort and mastery, no leaderboards, no
loss-framed streaks). The badge set should follow it.

**Scope**: a badge set for the tutoring model (first lesson mastered, a level finished in a subject, a catch-up done on time,
a "needs another go" lesson later mastered, N sessions attended), awarded by one function called where a lesson is marked and a
session is resolved; remove or archive the course badges; derive the level from points everywhere (drop the stored column or
keep it in step in the same transaction); one name ("Mastery points"); seed points computed from the seeded lessons.

**Acceptance**
- A student with a mastered lesson has "First Steps"; every badge shown can be earned in this product
- Level, points and "to next level" agree on every page, in every band
- The young band sees badges as pictures with one short line; no badge depends on beating another child
- Points on a seeded student equal the sum of their point events

**Tests**
- Negative: a lesson marked below the pass mark awards no mastery badge; a badge is never awarded twice
- Positive: marking the sixth lesson awards the level badge and notifies student and parent once
- Edge: mark re-released after moderation (points adjusted, badge kept or removed — decide); centre with awards switched off

**Built** (branch `r2-6-rewards`)
- **One badge function**: `awardBadgesFor(studentId, centreId)` in `lib/rewards/badges.ts` (next to `payLessonMastery`, chosen by
  the function lens: `lib/rewards/` owns the reward write paths). It counts the student's own records against every active
  badge's `criteria`, awards what is newly earned (`BadgeAward` unique on user+badge, `createMany skipDuplicates`; only the
  winning insert notifies), tells the student (`ACHIEVEMENT_EARNED`) and parent (`CHILD_BADGE_EARNED`, new template), and never
  throws (the caller's save stands). Returns early when the centre's rewards are off (`gamificationFor`).
- **Called from**: the lesson-completions route (MARKED / COMPLETED), the assessor release (`saveMark` in `lib/marking/load.ts`),
  the wrap-up route (every wrapped-up student), both attendance routes (Present / Late) and the catch-up PATCH (Completed).
  Called by the callers, not inside `refreshLessonProgress`, because `scripts/recountLessonProgress.ts` also calls that and
  a backfill should not notify families.
- **Badge set** (`TUTORING_BADGES`, `lib/config/gamification.ts`): First Steps (`lessons_mastered` 1, at the student's own pass
  mark via `masteryRulesFor` + `isMastered`), Level Up (`level_finished`: a placement flagged ready or a promotion passed),
  Caught Up (`catchup_on_time`: completedAt ≤ dueDate), Never Give Up (`tried_again`: a wrap-up Repeat on a lesson now mastered),
  Ten Sessions (`sessions_attended` 10: Present or Late). All BRONZE, `xpValue` 0: badges pay no points.
- **Archive, not delete**: `BadgeDefinition.isActive` already existed, so no schema change. Migration
  `20261211110000_r2_6_tutoring_badges` (data only) upserts the five by name and sets every other definition inactive. Lists
  hide inactive badges even when held (awards page, tutor's student page, student home count, profile count); the manual
  award route already refuses inactive ones.
- **Level and points**: chose **no points-derived level on any page** (research rule 5; the awards page already had none).
  The profile shows Mastery points + Badges; the tutor's student page shows Mastery points (Level and XP tiles gone). Every page
  reads the number through `masteryPoints()` (the spendable balance, as My awards and My prizes already did). The stored
  `GamificationProfile.level` stays in step inside `awardXP`'s transaction and in the seed (`calculateLevel`), but nothing shows it.
- **One name**: "Mastery points" (profile, tutor page, centre settings form; tutor redemptions column "Points"). The awards
  page's rules now list every earner, tutor stars included, from `XP_AWARDS`.
- **Young band**: `AwardsView` takes `young` (`studentBand(dob) === "young"`): bigger picture per badge (one icon per rule),
  name only.
- **Seed (R2-13 #8)**: `prisma/seed-rewards.ts` `seedPointsAndBadges` runs last in `main()`: writes the XPTransaction rows the
  live routes would (lessons marked ≥ 80, goals achieved, promotions passed, tutor stars, redemptions) and sets each student's
  profile from the ledger, then calls `awardBadgesFor`. `place()` in `prisma/seed-demo-extras.ts` now writes a marked lesson
  (85 %) for each lesson it counts as done, so the band students' points and badges follow from real records.
- **Decision**: moderation that lowers a released mark keeps the badge; points follow the existing rule (`payLessonMastery`
  pays once per completion and never claws back).
- **Not done**: a "needed another go" that was a mark below the pass mark later raised (no mark history: the completion row
  is updated in place; marked `ponytail:` in `badges.ts`). The seed's early fixed profile values in `prisma/seed.ts`
  (students 1–4) and `AGE_STUDENTS[].xp` in `seed-demo-extras.ts` are left as they were (overwritten by `seedPointsAndBadges`)
  to keep the merge with R2-13 small; they can be dropped there.
- Tests: `tests/api/badges.test.ts`, `tests/api/seed-points.test.ts`.
