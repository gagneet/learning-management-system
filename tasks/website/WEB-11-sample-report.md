# WEB-11 An example session report on the public site

**Status (2026-12-11):** Todo. Labels enhancement, ux; milestone 7.

## Why
The session report after every session is the main thing parents get, and the home page only describes it in words.

## Scope
- `/example-report`: one report in the same layout as `/dashboard/parent/reports/[id]` (shared component), filled with
  a made-up child, clearly marked "Example". No database read.
- Linked from Home's parents section and the parents' FAQ answer; in the sitemap.

## Tests
- Negative: the page renders without a session and reads nothing from the database.
- Positive: the page shows "Example" and the report sections parents see.
- Edge: the shared component still renders a real report unchanged (existing report tests).
