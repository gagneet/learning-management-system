# Next session prompt: gamification (after Tutoring Core)

Paste the block below into a new Claude Code session at `/home/gagneet/lms`.

---

Tutoring Core is done: TC-0 to TC-10 are in PRs #53 and #55 to #59. Merge order is #53, #56, #57, #58, #59, plus #55 (independent) and #54 (independent). Check which have merged, then start on **gamification**.

Follow CLAUDE.md:
- TDD, with tests in `tests/`;
- strict TypeScript, no `any`;
- function-lens before touching shared helpers;
- featuretrace markers (tag `gamification`);
- a PR for each slice, with labels and a milestone. Create the milestone "Gamification" if it doesn't exist.

**What exists today (verify before changing):**
- Config in `lib/config/gamification.ts`; `awardXP` in `lib/gamification-utils.ts`. Callers: `api/gamification/award-xp`, `v1/exercises/[id]/submit`, `v1/student-goals/[id]`. Homework grading in `api/academic/homework/[id]` writes XP directly in its own transaction and bypasses `awardXP`.
- Models, including overlapping ones:
  - `GamificationProfile`, `XPTransaction`, `Streak`;
  - `Badge` **and** `BadgeDefinition`/`BadgeAward`;
  - `Achievement`;
  - `Award`/`AwardRedemption`, the XP-to-prize shop.
- Student pages: `/dashboard/student/{gamification,achievements,awards}`.
- Research: `docs/research/australian-tutoring-platform-requirements.md`, line 212 and around it. Key points:
  - expected tangible rewards undermine intrinsic motivation;
  - public leaderboards demotivate low performers;
  - the ICO Children's Code and the OAIC draft children's code discourage reward-exploiting nudges.

**Goals, in order:**
1. **Audit and consolidate the model.** Map every gamification table, route and page and say which are used. Merge `Badge` into `BadgeDefinition`/`BadgeAward` (or the reverse) with a reviewed, data-preserving migration (archive first; no `db push`). Remove dead code.
2. **XP from the tutoring core, server-side only, idempotent.** Award XP from the work record (`lib/tutoring/work-record.ts` events):
   - completing a plan item;
   - submitting an exercise, scaled by score;
   - a paper work mark;
   - attending a session (attendance PRESENT);
   - homework on time.

   One source of truth for amounts in `lib/config/gamification.ts`. Dedupe with a unique key per (student, source event), so retries never double-award. Every award goes through `awardXP` and is audited.
3. **Ethical defaults, as configurable centre settings:**
   - no public leaderboard; at most a cooperative class goal;
   - streaks framed as "days practised this week", with automatic freezes and no loss-framed warnings;
   - prizes from the award shop are occasional and tutor-granted, not a price list (keep the shop behind a centre setting, off by default);
   - never show a ranked list of named children on a shared screen.
4. **Age-banded presentation:** a simpler, larger, picture-led rewards view for younger students, derived from Year level / assessment age. Meets WCAG 2.2 AA in all three themes; the existing a11y spec (`tests/a11y.spec.ts`) must cover the new pages.
5. **Tutor and parent views:**
   - the tutor console tile shows XP earned this session, with a quick "well done" award (rate-limited and audited);
   - parents see effort and progress, not rank.
6. **Tests:**
   - Jest for the XP rules, idempotency, the centre settings and the audit;
   - Playwright for a student earning XP through a plan item and seeing it, the tutor's quick award, and parent visibility;
   - keep the full E2E suite green.

Constraints:
- the centre comes from the session or record, never from the request body;
- no Kip McGrath branding;
- production DB changes only via committed migrations;
- reseeding production needs my explicit OK.

Start with goal 1 and show me the audit table before migrating anything.

---
