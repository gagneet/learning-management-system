# GD-3 In-app guided tour for parents and students

**Status (2026-12-10):** Todo.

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

## Acceptance
- Shown once after first sign-in; never during a live session; replay from Help.

## Tests
- Negative: not shown to staff roles; not shown again after Skip or Finish; not shown while the student is in a live session.
- Positive: the stops follow the Markdown order; every `data-tour` target exists on its page.
- Edge: a stop whose target is missing (e.g. no children linked yet) is skipped, not stuck; shared device with no user setting.
