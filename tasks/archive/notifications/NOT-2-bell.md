# NOT-2 The bell

**Status (2026-12-10):** Done (2.5.0, PR #156). Depends on NOT-1. No shell edits: `NotificationBell.tsx` and `lib/notifications.ts` only.

## Goal
The bell looks like the rest of the redesign, says how urgent each notice is, and works by keyboard and screen reader.

## Scope
- Titles reworded to the wording rules (sentence case, no emoji, no "!").
- Icons: a lucide icon per type in a typed `Record<NotificationType, LucideIcon>` (a new type without an icon fails
  `tsc`); an unknown stored type falls back to `Bell`. Emoji removed.
- Severity: `URGENT` and `HIGH` rows show a coloured left rule (`need-help`, `need-stuck`: a non-text mark) and a word
  ("Urgent", "Soon") in `ink-2`, since the amber and orange need colours are under 4.5:1 as text. Unread rows use
  `bg-paper` and a role-coloured dot with "Unread" for screen readers. Badge uses `need-help`.
- Time: relative label inside `<time dateTime=…>`.
- Focus: opening moves focus to the panel heading; Escape closes and returns focus to the bell.
- A polite live region says "N new notification(s)" when the unread count rises between polls (not on first load).
- "Clear all" asks again in place ("Clear all 7? Yes, clear / Keep") instead of deleting at once.
- Delete `getNotificationColor` (unused).

## Tests (tests/api/notification-bell.test.ts, render with react-dom/server + pure helpers)
- Negative: no title contains an emoji or "!"; an unknown type renders the fallback icon, not nothing.
- Positive: every `NotificationType` has an icon and a severity word for URGENT/HIGH; the live-region text for 1 and 3
  new notices.
- Edge: count falls (read elsewhere) → no announcement; first load → no announcement.
