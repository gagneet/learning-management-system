# AUD-simplify-4: remove the dead 1.x age-tier system

Status: In review: PR #255

Finding: M2 ([reports/simplify.md](reports/simplify.md)). Checked against master at 2.11.0 with function lens.

## Goal
A value a browser kept from 1.x can no longer enlarge every page. One rule decides a student's age tier:
`studentTier()` in `lib/student-band.ts`.

## Findings as found
- `lib/design/age-tiers.ts`: `AGE_TIERS`, `calculateAge` and `getAgeTierFromAge` had no callers outside the file.
  `getAgeTierFromDateOfBirth` (365.25-day floors) had 2 callers: `POST /api/v1/families/[id]/students` and the people
  import. Confirmed.
- `ThemeProvider`: `setTier`/`setFontSize` were never called (`useTheme()` callers read only `themeMode` and
  `accessibilityMode`), but the provider still read `localStorage.ageTier` and wrote it to `<html data-tier>`. Confirmed.
- **Correction to the report:** the `[data-tier]` rules in `app/globals.css` are not dead. `AppShell` puts
  `data-tier` (from `studentTier`) on the student shell frame, so the rules size text in the 5–8 (20px) and 9–13 (17px)
  shells. Deleting them would shrink the current bands. They are kept, scoped to `[data-shell][data-tier=…]`.
- The two 1.x rules disagreed on a birthday: a child who turns 9 today was stored `TIER1` while the shell showed 9–13.

## Scope
- Delete `lib/design/age-tiers.ts`.
- `ThemeProvider`: drop `tier`, `setTier`, `fontSize`, `setFontSize`, the `data-tier` on `<html>` and the saved
  `ageTier`; remove a stale `localStorage.ageTier` on load, so returning browsers recover.
- `app/globals.css`: tier text sizes apply only to the shell frame (`[data-shell][data-tier="tier1"|"tier2"]`).
- Students added in the app or by import store `User.ageTier` from `studentTier()`.
- Tutor student page: stop selecting `ageTier` (never shown).
- Not in scope: dropping the `User.ageTier` column and the `ageTier` field on `PATCH /api/users/me` (a reviewed
  migration later, as the report says). No migration, no re-seed.

## Tests (`tests/api/legacy-age-tier.test.ts`, `tests/api/people.test.ts`)
- neg: `ThemeProvider` sets no `data-tier` on `<html>`, never saves `ageTier`, has no `setTier`/`fontSize`;
  `lib/design/age-tiers.ts` is gone.
- pos: a stale `ageTier` is removed from `localStorage`.
- edge: the tier text sizes are scoped to `[data-shell]` (no bare `[data-tier=` rule); a child who turns 9 today is
  stored `TIER2`, as the shell shows.
