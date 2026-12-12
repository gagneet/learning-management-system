# WEB-8 Remove claims the product does not make

**Status:** Done (2.4.0, PR #179).

## Goal
Legal pages say only what is true: no FERPA (US), no promised 7-year audit retention.

## Scope
- `/privacy` and `/terms`: drop FERPA; say audit records are kept and the app has no screen that deletes them.

## Tests
- Negative: neither page contains "FERPA" or "7 years".
- Positive: both still render one `h1` and their contents links.
- Edge: `/gdpr` left for the owner to decide.

Superseded 2026-12-10 (decisions 9–10): `/gdpr` removed; audit logs now "kept for at least 7 years" (a stated
minimum, backed by nothing deleting them). `tests/api/legal-claims.test.ts` checks the new wording.
