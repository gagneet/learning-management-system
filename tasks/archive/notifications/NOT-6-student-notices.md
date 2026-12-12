# NOT-6 Students aged 5–13 see what is sent to them

**Status (2026-12-10):** Done (2.6.0, PR #186). Option (a), a News card (see `tasks/archive/DECISIONS-2026-12-10.md`).

## Built
- `takeStudentNews(userId, tier)` (`lib/student-news.ts`): own unread rows, newest first, at most 3, marked read in the
  server render (only the rows shown; repeat-safe). Returns nothing for 14+ (they keep the bell).
- `NewsCard` on `YoungHome` (picture per type from the bell's `iconFor`, now in `components/notification-icons.ts`;
  "Well done!" for badge and promotion) and `MiddleHome` (plain list). Only in-app links are links; no link = text.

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
- Negative: only the student's own rows are read and marked (so staff-only types never show); 14+ get no card.
- Positive: an unread badge notice shows on Home and is marked read after.
- Edge: no unread → the card is not rendered; more than 3 → the rest stay unread; no link → text, not a link.
