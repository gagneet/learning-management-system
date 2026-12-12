# AUD-wcag-5: Skip link target on every page (wcag M6, Low 10)

Status: In review: PR #256

## Goal
"Skip to content" (root layout, `href="#main-content"`) lands on the page's `<main>` on every signed-in page.

## Findings (verified against master 2.11.0)
- M6 confirmed exactly: 11 `<main>`s had no id (student exercise player, student lesson, placement lesson, tutor
  suggestions, catch-up detail, suggest-a-change, level page, level lesson edit and new, help detail and help list), and
  the assessor queue (`/dashboard/assessor`, `/promotions`) rendered a `<div>`, so no main landmark at all.
- Low 10 confirmed: Parent Home went h1 → h3 (subject cards); the assessor queue h2 → h4 (`AttemptReview`).

## Why not one fix in the shell
Pages own their `<main>` (`PageBody`, `QueueLayout`, `DocPage`, the student homes…), and `PageBody` also serves
`app/error.tsx` / `app/not-found.tsx` outside the shell. Moving the landmark into `AppShell` would mean changing ~25
files and a nested-`main` risk, so the fix is per page plus a guard test that every dashboard/admin page reaches the
target.

## Scope
- `id="main-content"` + `scroll-mt-20` on the 11 `<main>`s; `AssessorQueue`'s outer `<div>` → `<main id="main-content">`.
- Headings: Parent Home subject names h3 → h2; `AttemptReview` takes `heading` (`h4` default, `h3` in the assessor queue).

## Tests
- Neg (`tests/api/skip-link-target.test.ts`): every `page.tsx` under `app/dashboard` and `app/admin` that renders reaches
  a `<main id="main-content">` through its imports (failed on the 12 pages above before the fix).
- Edge (same file): no `<main` under `app/` or `components/` without `id="main-content"`; the root skip link still
  points at `#main-content`.
- E2E (`tests/a11y.spec.ts`): each audited page has exactly one `main#main-content`; on the assessor queue, Tab → skip
  link, Enter, Tab lands inside `main`.
