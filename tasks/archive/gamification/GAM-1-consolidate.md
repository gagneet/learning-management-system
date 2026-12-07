# GAM-1 Consolidate the gamification model

## Decisions (owner, 2026-12-01)
- Legacy `Badge` → `BadgeDefinition`/`BadgeAward`; duplicates collapse to the earliest `earnedAt` per (student, badge).
- The 3 legacy names become BRONZE definitions in the matching category.
- Drop `Streak`, `LeaderboardOptIn`, `GamificationProfile.streak`, `GamificationProfile.nextLevelXP`. Keep `Achievement` (GAM-6).
- Existing data/seed need not be retained; seed is rewritten to the new model.

## Scope
- Migration: merge Badge, drop dead tables/columns/enums, `XPTransaction @@unique([userId, source, sourceId])`, `XPSource.TUTOR_RECOGNITION`.
- `awardXP` idempotent on (userId, source, sourceId): a retry returns `null` and changes nothing.
- `refundXP` for redemption rejections (balance only).
- Route the bypass writers (homework grading, promotion test, redemption refund) through the helpers; amounts live in `lib/config/gamification.ts`.
- `award-xp` records `TUTOR_RECOGNITION`; `award-badge` awards a `BadgeDefinition` by id (idempotent, audited, centre from the record).
- One student page: `/dashboard/student/gamification`; `/achievements` and its leaderboard removed; links repointed.
- Readers of `Badge`/streak switched to `BadgeAward`; level maths uses `calculateLevel(xp)`.

## Out of scope
New XP sources (GAM-2), "days practised" (GAM-3), age-banded UI (GAM-4).

## Tests
Negative: duplicate (userId, source, sourceId) awards nothing; refund of 0/negative rejected; award-badge forbidden cross-centre, for self, for non-students, unknown badgeId 404; promotion XP when no profile exists is not lost.
Positive: awardXP creates profile + ledger row and recomputes level; refundXP credits totalXP only; homework grading awards configured XP once; award-xp uses TUTOR_RECOGNITION; award-badge creates one BadgeAward and audits.
Edge: manual awards with no sourceId are never deduplicated; level boundary (99→100 XP); re-awarding the same badge is a no-op 200; migration SQL collapses duplicates to the earliest date (db test, rolled back).

## Deploy
`npm run db:archive:legacy -- 'public."Badge"' 'public."Streak"' 'public."LeaderboardOptIn"'` then `npm run db:prod:migrate`.
