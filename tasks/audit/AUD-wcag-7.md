# AUD-wcag-7: Widen the axe spec: every role, three widths, three themes (wcag report "AUD-wcag-7"; Low 2)

Status: In review: PR #272

## Goal
`tests/a11y.spec.ts` scans every demo role's main pages at 1440, 390 and 320 px in Light, Gray and Dark, so a contrast,
structure or reflow regression on any of them fails a test. Plus two small leftovers from AUD-wcag-4 and AUD-wcag-6.

## Findings (checked against master 2.11.0 + AUD-wcag-1..6)
- The spec covered student, teacher, supervisor, parent1 and centre admin at the default 1280 px only, and set the
  theme by writing `User.themePreference` (so the file had to run one test at a time).
- Missing, as the report and AUD-wcag-4 said: super admin, finance, assessor, the three age-band students
  (`student.young@`, `student.middle@`, `student.teen@`), the analytics pages, the live console, and the narrow widths.
- **Low 2, confirmed.** The young path (`LevelProgress variant="path"`) was `<ol role="meter">` with `<li>`s: the role
  removed the list, so axe `listitem` failed on every young Home and Assessment page. AUD-wcag-4 left it here.
- **AUD-wcag-6 leftover, confirmed.** `InviteOutcome` (`app/admin/users/PeopleForms.tsx`) mounted with its text already in
  its own `role="status"` (or a done `FormMessage`), which screen readers announce unreliably.

## Scope
- Spec: one test per role and width; each page loads once, then axe runs in each theme (the `applyThemeMode` classes set
  in the browser, transitions off so no half-changed colour is read). No database writes, so the file runs in parallel.
  At 320 px each page also must not scroll sideways (1.4.10). Help request details and the live console at each width.
- `LevelProgress` path: the meter props on a wrapping `<div>`, the `<ol>` of stones `aria-hidden` (the meter's
  `aria-valuetext` already says "2 of 8 lessons").
- Invitations: `OutcomeRegion`, one `role="status"` that stays mounted (zero-size while empty) around the outcome in
  **Send invitation**, **Create a reset link** and the import form's invitations. `InviteOutcome` sets no live role.

## Not verified
The Playwright spec could not be run here (no database). Pages new to it may show violations no one has scanned since
the report (for example reflow at 320 px on pages AUD-wcag-2 did not list). Run it on a seeded copy before relying on it.

## Tests
- Unit (`tests/api/ui-primitives.test.ts`): neg: no `role` on the path's `<ol>`; pos: `<div role="meter">` wraps an
  `aria-hidden` `<ol>` with the value text; edge: a level with no lessons is an empty list in a meter.
- Unit (`tests/api/wcag-media-motion.test.ts`): neg: the invite and reset buttons render an empty `role="status"` before
  anything is sent; pos: the empty region is zero-size, not `display:none`, and the import form has one too; edge:
  `InviteOutcome` sets no role, and all three uses sit inside `OutcomeRegion`.
- E2E (`tests/a11y.spec.ts`): 11 roles × 3 widths × 3 themes, public pages, help details and the live console.
