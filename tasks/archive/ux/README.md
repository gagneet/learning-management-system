# UX: cards, lists, help requests, touch (milestone: UX touch)

Evidence base: `docs/research/ux-cards-lists-touch.md` (audit §2, research §3, rules §4, owner decisions §5).
Featuretrace tags: `ui-card`, `list-toolkit`, `help-request`. One PR per slice, labels `ux` + `a11y`, milestone "UX touch".

| Slice | Goal | Depends on |
|---|---|---|
| UX-1 | One card primitive (`Card` / `LinkCard` / `StatTile`, stretched link); migrate dashboards; no inert hover | — |
| UX-2 | List toolkit: URL-synced search + sort asc/desc + filters + pager + result count; pilot on tutor lists | — |
| UX-3 | Help-request detail page + actions (tutor, supervisor, student); console one-tap actions; notification on create | UX-1 |
| UX-4 | Help inbox lists (tutor, supervisor) using the toolkit; My Day / stat tiles link into it | UX-2, UX-3 |
| UX-5 | Touch-target pass: 44px baseline, hover-only/`title=`-only info removed, `div onClick` fixed; tablet a11y spec | UX-1 |
| UX-6 | Student young band (5–8): 64px primary targets, picture+word labels, one-button help, idle sign-out | UX-5, GAM-4 band helper, D4/D6 |
| UX-7 | Roll the list toolkit out to remaining lists (student, parent, supervisor, admin) | UX-2 |
| UX-8 | Dead ends: no-op buttons, role-forbidden cards/links, unused components | — (can ship first) |

Suggested order: UX-8 → UX-1 ‖ UX-2 → UX-3 → UX-4 → UX-5 → UX-7 → UX-6.

Every slice: tests first (negative → positive → edge), strict TS (no `any`), function-lens before editing
shared helpers, featuretrace markers on 3+ file chains, `tests/a11y.spec.ts` green in Light/Gray/Dark,
full E2E suite green. No new runtime dependency (debounce = `setTimeout`, sort/filter = Prisma + `searchParams`).

**Status (2026-12-07):** all done: UX-1 #76, UX-2 #77, UX-3 #74, UX-4 #75, UX-5 #78, UX-6 #79, UX-7 #80 (7a) and #81 (7b), UX-8 #69.
