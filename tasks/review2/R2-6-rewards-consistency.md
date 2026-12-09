# R2-6: Rewards that match what students actually do (todo, P2)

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
