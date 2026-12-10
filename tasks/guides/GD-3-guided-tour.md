# GD-3 In-app guided tour for parents and students

**Status (2026-12-10):** Done (2.3.0, PR #159).

## Goal
On a parent's or student's first sign-in, offer a short tour: a card points at each part of the screen in turn, using the
stops in `docs/user-guides/roles/parent-tour.md` and `student-tour.md` (each stop has a stable `id`). Skippable, can be
replayed from **Help**.

## Scope
- No tour library: a small client component with the native `<dialog>` (or the Popover API) and `scrollIntoView`; targets
  marked with `data-tour="<stop id>"` on the existing elements.
- Stop text in one TS file per tour, copied from the Markdown tour (the Markdown stays the reference; a test checks the ids match).
- Seen flag: `User.settings` (or a field already used for preferences); fall back to `localStorage` on a shared device.
- Age bands: the 5–8 tour has fewer stops, larger type and read-aloud (`ReadAloudButton`); the 14+ tour uses the teen shell.
- Accessible: focus moves into the card, Escape closes, works with keyboard only, respects reduced motion.

## As built
- The tour runs on the role's Home only (`/dashboard/parent`, `/dashboard/student`). Stops that are about another page
  point at that page's link in the main menu (a link folded under **More** points at **More**; a menu hidden on a phone
  gives a centred card). Only the two Home cards carry `data-tour` (`parent-4-progress`, `parent-5-next-session`), so the
  shell files are untouched. Stops before sign-in (`parent-1-invite`, `student-1-sign-in`) are the welcome card.
- Seen flag: `User.accessibilitySettings.tourSeenAt` (the existing per-user preferences JSON; no migration), written by
  `POST /api/users/tour` (next to `/api/users/theme`: own preference, not audited), plus `localStorage` per user id.
- Ages 5–8: six stops (no My Sessions, lesson or Quick Check stops), `young` wording, larger type, **Read to me**.
- Replay: **Take the tour** on `/docs/parent` and `/docs/student` (Help in the account menu) → `?tour=1`.

## Acceptance
- Shown once after first sign-in; never during a live session; replay from Help.

## Tests
- Negative: not shown to staff roles; not shown again after Skip or Finish; not shown while the student is in a live session.
- Positive: the stops follow the Markdown order; every `data-tour` target exists on its page.
- Edge: a stop whose target is missing (e.g. no children linked yet) is skipped, not stuck; shared device with no user setting.
