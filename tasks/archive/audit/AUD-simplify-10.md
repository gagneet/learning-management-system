# AUD-simplify-10 Docs drift: CLAUDE.md paths and tree, video doc, transfer guide, owners check

**Status (2026-12-12):** In review: PR #267 (branch `aud-simplify-10`).

## Goal
The "Docs drift" section and L3 of `reports/simplify.md`: CLAUDE.md names files and routes that are gone, two docs
describe routes that don't exist, and `repolens owners --check` fails on master.

## What the code said (verified 2026-12-12, master 18cafd5)
- CLAUDE.md: `docs/api.md` (twice) and 11 "Additional Resources" files don't exist at the named paths; they live under
  `docs/api-reference/`, `docs/architecture/`, `docs/deployment-operations/`, `docs/troubleshooting/`, `docs/business/`.
- Project tree: `app/api/{courses,academic-profile,attendance,classes,cohorts,gamification}`,
  `v1/students/[id]/{assessments,next-content}` (AUD-simplify-2), `dashboard/student/achievements`,
  `lib/sessionPlanning.ts` are gone; `tutor/attendance/[id]` is `[sessionId]`, `tutor/students/[id]` is `[studentId]`;
  `components/dashboard/CollapsibleSection.tsx` and `lib/config/constants.ts` are dead (deleted in AUD-simplify-1).
- `requirePermission` example: 0 callers. Notifications are polled, not WebSocket. `npm run lint` also lints
  `scripts/ proxy.ts prisma.config.ts`. `tests/navigation-redirects.spec.ts` is gone (`navigation-wayfinding.spec.ts`).
- Gamification: badge categories are COMPLETION, STREAK, MASTERY, SOCIAL, SPECIAL (not PARTICIPATION); no
  achievements page; no points-derived level.
- CLAUDE.md had no line for the student-read owner (`lib/tutor-student-access.ts`, AUD-simplify-7): added.
- AUD-simplify-5's `dayKeyInZone` and age owners were already in CLAUDE.md.
- Video doc: its API section was already fixed by AUD-simplify-2. Still wrong: `db:push` as setup, a student
  `/dashboard/student/sessions/[id]/video` page (students join the tutor page from My Sessions), one-click recording
  (recording is consent-gated, no button), "audit logging for all video access" (joins are `VideoParticipant` rows).
- Transfer guide: 697 lines about `/api/admin/transfer-user/export|import`, `/api/centers`, `/api/audit`: none exist.
  Rewritten as what a centre can do today (deactivate, free the email, place again) and what a transfer would need.
- `owners --check`: the session-plan concept flagged `carryOverInto` (WF-3d's documented second writer). Added
  `lib/tutoring/carry-over.ts` to the concept's `allow` and rule. `.repolens/canonical_owners.json` is regenerated in
  the same commit because `--check` fails on a stale artefact (it was also missing AUD-simplify-7's concept).

## Tests
- neg: `tests/api/claude-md-paths.test.ts` fails on master's CLAUDE.md (12 missing `docs/` paths)
- pos: it passes now; `repolens owners --check` exits 0
- edge: globs (`lib/marking/*`) and import specifiers (`@/lib/prisma`) are not treated as paths
