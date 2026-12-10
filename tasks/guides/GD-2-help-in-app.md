# GD-2 The guides inside the app

**Status (2026-12-10):** Done (2.3.0, PR #153).

## Goal
A signed-in person opens **Help** and reads the guide for their role, without leaving the app. One source: the Markdown in
`docs/user-guides/roles/`.

## Scope
- The public `/docs` page (`app/docs/page.tsx`) already has a short hand-written section per role; link each section to
  the full guide, and add `/docs/[role]` that renders the role's Markdown.
- Rendering: no Markdown library is installed. Decided: no new dependency. `parseMarkdown` in `lib/guides.ts` handles the
  subset the guides use and `components/guides/GuideMarkdown.tsx` renders React elements; the pages are static at build.
- Help link in the user menu points to the signed-in role's guide.

## Acceptance
- Each of the eight guides renders with headings, lists and tables; links between guides work.
- No guide is behind sign-in (they contain no private data), so parents can read them before their invitation arrives.

## Tests
- Negative: an unknown role slug returns 404; raw HTML in a guide is not rendered (escaped).
- Positive: each role slug renders its guide heading; the Help link for a parent goes to the parent guide.
- Edge: a guide with a table wider than a phone scrolls inside its box, not the page.
