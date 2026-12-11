# AUD-wcag-1: Focus you can see and find (wcag M1, M5, M7, Low 6)

Status: Done (2.9.0, PR #223)

## Goal
A keyboard user can always see where focus is, in Light, Gray and Dark, and focus never sits under a sticky bar.

## Findings (checked against the code on 2026-12-11)
- **M1, confirmed.** `app/globals.css:68` drew the ring as the role colour at 40 % (1.3–1.9:1). It also went wider than
  the report says: 15 files set their own ring with `focus:outline-none focus-visible:ring-…`, either `/40` role rings
  (tutor console, lesson plan button, report review, resolve session) or `blue-300`/`blue-400`/`#0E7C86/40`, which are
  2–2.5:1 on white (error and 404 pages, idle sign-out, help request actions, confirm button, paper upload, exercise
  player answers). Rings around cards and choices (`has-[.card-link:focus-visible]`) used the role bar colour, which
  is under 3:1 on gray-800 in Dark.
- **M5, confirmed.** No `scroll-padding` anywhere; staff top bar 64 px, parent and 9–13 headers up to 128 px with the
  trail row, the 5–8 rail 75 px at the bottom on a phone.
- **M7, confirmed.** `NotificationItem` had `focus:bg-subtle focus:outline-none` (1.08–1.13:1).
- **Low 6, confirmed.** The auto-graded switch had `focus:outline-none` and no ring; "Jump to a page" showed focus only
  as a 1 px border change.
- **Not in the report:** the teen (14+) sidebar is dark in every theme, so a role-ink ring would be under 3:1 there.

## Scope
- `app/globals.css`: one solid ring, `outline: 3px solid var(--role-ink)` (2 px offset). In Dark, and in the teen
  sidebar (`.focus-light`), the colour is `var(--role-pill)`. `.focus-ring` draws the same ring on a wrapper when its
  input has none (`PageSearch`). `scroll-padding-top: 5rem` on `html`, 8.5rem with the parent or 9–13 shell,
  `scroll-padding-bottom: 5.5rem` with the 5–8 shell.
- Every hand-written `focus-visible:ring-*` and its `focus:outline-none` removed, so the global ring applies.
- Card and choice rings: `ring-[var(--role-ink)]`, `dark:` `ring-[var(--role-pill)]`.
- Bell item: no `focus:outline-none`; the ring is drawn inside the row (`outline-offset: -3px`) because the panel
  scrolls and would clip it.
- Auto-graded switch: `focus:outline-none` removed.
- Left for later: the admin form inputs with `focus:ring-2 focus:ring-blue-500` (solid, ≥ 3:1 on white; not in the
  report); the required-field `*` in `AssessmentLevelDetailClient` (contrast, AUD-wcag-4 territory).

## Tests
- Vitest `tests/api/focus-visible.test.ts`:
  - Neg: the global rule is solid (no `color-mix`, no transparency); no `focus-visible:ring-*` left in `app/` or
    `components/`; no ring in the role bar colour; the bell item and the switch keep the outline.
  - Pos: every role's ink (and the neutral tint) is ≥ 3:1 on paper, white, subtle, its own pill, the three age-band
    pages and the Gray theme grounds (read from `globals.css`); every role's pill is ≥ 3:1 on the Dark theme grounds,
    gray-700/800/900 and the teen sidebar; the teen sidebar's nav and account button opt into `.focus-light`.
  - Edge: scroll padding clears each sticky bar; "Jump to a page" draws the ring on its label.
- Playwright `tests/a11y-focus.spec.ts` (needs the seeded demo database):
  - Neg: Tab to a sidebar link in Light, Gray and Dark; the computed outline is solid, opaque and ≥ 3:1 against the
    ground behind it.
  - Pos: open the bell, Tab to a notification; it has an outline.
  - Edge: finance fees page, Shift+Tab 40 stops up from the footer; no stop ends above the top bar's bottom edge.
