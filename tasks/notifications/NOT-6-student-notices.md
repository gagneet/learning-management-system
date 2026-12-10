# NOT-6 Students aged 5–13 see what is sent to them

**Status (2026-12-10):** Todo. Decided: option (a), a News card (see `tasks/DECISIONS-2026-12-10.md`).

## Seen
`ACHIEVEMENT_EARNED` and `ASSESSMENT_PROMOTED` are written for students, but the bell is only in `TopBar` (staff and
students 14+) and `ParentNav`. `StudentTabs` (9–13) and `YoungRail` (5–8) have no bell, so those rows are never read.

## Options
- (a) A "News" card on the student Home listing unread notices (picture-led for 5–8), marked read when shown. No shell
  change.
- (b) Add the bell to `StudentTabs` and `YoungRail` (shell change; other work is editing the shell now).
- (c) Stop writing notifications to students under 14; the Home already shows new badges and promotions.

Recommended: (a). It fits the young-band design (no dropdowns) and keeps the shell untouched.

## Tests (for the chosen option)
- Negative: a 5–8 student never sees staff-only types.
- Positive: an unread badge notice shows on Home and is marked read after.
- Edge: no unread → the card is not rendered.
