# UX-1 One card primitive

## Goal
Every card that looks clickable is clickable, with one primary action, and nothing inert looks clickable.

## Scope
- `components/ui/Card.tsx`: `Card` (static, no hover styles), `LinkCard` (`href`, `title`, optional `description`, `icon`, `badge`, `actions` slot), `StatTile` (value + label; `href` optional → `LinkCard`, else `Card`).
- `LinkCard`: `relative` container; title is `<h3><Link className="after:absolute after:inset-0 ...">`; `actions` rendered `relative z-10` with ≥8px gap; focus ring via `has-[:focus-visible]:ring-4`; `active:` feedback; no translate/scale.
- `tailwind.config.ts`: `future: { hoverOnlyWhenSupported: true }`.
- Migrate `ActionCardsSection` and delete `components/ClickableCard.tsx` (update `app/about/page.tsx`).
- Link the unlinked tiles/cards listed in research §2.2–2.5 (student academic-age tiles → assessment; tutor My Day stat tiles; marking KPI → anchors; student/tutor session cards; tutor student cards; parent dashboard tiles → assessment/payments; admin KPI tiles; supervisor unplaced-student rows; approval card → invoice). Remove `hover:shadow`/`hover:-translate` from cards that stay static.

## Out of scope
Help-request cards (UX-3), list toolbars (UX-2), touch sizes of non-card buttons (UX-5).

## Acceptance criteria
- `grep -rn "hover:-translate" app components` returns nothing; `ClickableCard` is gone.
- Every `LinkCard` has exactly one `<a>` as primary link; its accessible name is the title only (not the whole card text).
- A secondary action inside a `LinkCard` activates itself, not the primary link.
- Parent dashboard has at least one link per section.

## Tests
Negative: `LinkCard` with `actions` renders no `<a>`/`<button>` nested inside another interactive element (Jest render via `react-dom/server`, assert DOM); `StatTile` without `href` renders no link and no hover class; card whose target route redirects the viewer's role is not rendered (Playwright supervisor: no link to `/admin/classes`).
Positive: clicking the card body of a student session card navigates to the session page; Tab reaches the primary link once and shows a visible ring; the secondary "Join" button opens its own target (Playwright, tests/ux-cards.spec.ts).
Edge: long titles wrap without breaking the stretched area; Dark/Gray theme contrast of focus ring passes axe; card text remains readable by screen reader (link name = title).

## Files likely touched
`components/ui/Card.tsx` (new), `components/dashboard/ActionCardsSection.tsx`, `components/ClickableCard.tsx` (delete), `tailwind.config.ts`, `app/dashboard/{student,tutor,parent,supervisor}/*DashboardClient.tsx`, `app/dashboard/AdminDashboardClient.tsx`, `app/dashboard/tutor/my-day/MyDayClient.tsx`, `app/dashboard/tutor/{sessions,students,marking}/page.tsx`, `app/dashboard/student/sessions/page.tsx`, `app/dashboard/supervisor/governance/approvals/page.tsx`, `tests/ux-cards.spec.ts`, `tests/a11y.spec.ts`.

## Dependencies
None.

## Status (2026-12-01)
Built. `components/ui/Card.tsx` holds `Card`, `LinkCard` and `StatTile`, following Chrome's card guidance and Adrian Roselli's "block links" pattern:
- the title is the only primary link (so the link's name is just the title), stretched over the card with `::after`;
- secondary actions sit above it (`relative z-10`);
- the focus ring comes from `has-[.card-link:focus-visible]`;
- there's no translate or scale on hover.
`hoverOnlyWhenSupported` is on. `ClickableCard` and the interim `ui/LinkCard` are deleted.

Linked where the research found inert cards:
- student KPI, academic-age, session, course and badge cards;
- tutor dashboard tiles, not-started chips and session cards;
- My Day tiles;
- marking KPIs, which jump to sections on the page;
- tutor session and student cards;
- parent progress tiles;
- admin KPIs;
- supervisor unplaced students (for roles that can place them);
- approval → invoice (when the viewer can open invoices).

Not linked: the parent sections for schedule, homework, activity and badges, because no parent page exists for them yet (no placeholder navigation). "At least one link per section" waits for those pages.
