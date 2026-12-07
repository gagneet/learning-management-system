# Gamification (milestone: Gamification)

Evidence base: `docs/research/gamification-young-learners.md` (design rules 1–23) and
`docs/research/australian-tutoring-platform-requirements.md` §Gamification.
Featuretrace tag: `gamification`. One PR per slice, labels + milestone "Gamification".

| Slice | Goal | Depends on | Status |
|---|---|---|---|
| GAM-1 | Consolidate the model; single XP write path; idempotency key | — | Done (PR #63) · [archived](../archive/gamification/GAM-1-consolidate.md) |
| GAM-2 | XP from the tutoring work record (plan item, exercise, paper mark, attendance, homework on time) | GAM-1 | Superseded by mastery-only XP (PR #90) · [archived](../archive/gamification/GAM-2-xp-from-work-record.md) |
| GAM-3 | Ethical centre settings: no leaderboard, cooperative class goal, "days practised this week", shop off by default | GAM-1 | Partly done (open: days practised this week) |
| GAM-4 | Age-banded "My progress" view; WCAG 2.2 AA in 3 themes; a11y spec | GAM-2, GAM-3 | Partly done (open: age-banded My progress) |
| GAM-5 | Tutor console XP-this-session tile + quick "well done" (rate-limited, audited); parent effort view | GAM-2 | Partly done (open: XP-this-session tile) |
| GAM-6 | Achievement analysis and decision (keep, merge into badges, or remove) | GAM-1 | Todo |

Every slice: tests first (negative → positive → edge), strict TS, function-lens before
editing shared helpers, `@featuretrace:gamification` on each file in the chain, full E2E suite green.
