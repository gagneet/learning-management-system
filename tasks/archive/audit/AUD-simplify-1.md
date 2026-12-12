# AUD-simplify-1 Delete dead files and exports

**Status (2026-12-12):** In review: PR #271 (branch `aud-simplify-1`, stacked on `aud-simplify-10`).

## Goal
L1, L2, L9, L10 and part of M7 of `reports/simplify.md`: remove code and docs nothing uses, about 23.9k lines (21.9k
of them the `docs/lms.md` class-diagram dump).

## What the code said (verified 2026-12-12, on aud-simplify-10 = master 18cafd5 + docs fixes)
Deleted (0 importers; only comments, CHANGELOG history and old deployment records name them):
- `lib/query-helpers.ts`, `components/dashboard/CollapsibleSection.tsx`, `components/help/HelpRequestList.tsx`,
  `lib/config/constants.ts` (`APP_CONFIG`, USD), `components/navigation/Wayfinding.tsx` (re-export shim; "Related"
  comments now point at `components/shell/Breadcrumbs.tsx` and `components/help/HelpQueue.tsx`)
- `docs/lms.md`, `TEST_RESULTS.md`, `DEPLOYMENT_SUMMARY.md`, `docs/CODE_REFACTORING_SUMMARY.md` (none linked from
  README or docs/INDEX.md)
- Exports: `tenancy` `canAccessCentre` / `getCentreIdFromSession` / `buildCentreWhereClause`; `getXpForNextLevel`
  (`GAMIFICATION_CONFIG` no longer exported); `resolvePromotionTest`; `hasLessonPlanContent`; `PLAN_WARNING_TEXT`
- M7: `videoService.getRoom/deleteRoom/startRecording/stopRecording/getRecording/listRecordings/deleteRecording/
  getRoomUrl/validateWebhookSignature` and the recording types (the video page uses only `createRoom` and
  `generateToken`); `@daily-co/daily-react` (never imported; lockfile drops it and jotai, lodash.throttle)

Kept, where the report was out of date or wrong:
- L9 public assets: already gone from master (AUD-performance-2).
- `TIER_SURFACES`: not test-only dead code; `tests/api/focus-visible.test.ts` checks the focus ring's contrast on it.
- `scripts/fix-missing-assets.sh`: `docs/user-guides/troubleshooting.md` still tells people to run it.
- `promotionXp(_outcome)`, the dead rbac helpers and the 17 unchecked permissions: AUD-simplify-6 (M4).
- The `VideoProvider` enum: left until a migration touches it (as the report says).

## Tests
- neg: `npx tsc --noEmit`, the client-boundary test and `npm run build` pass; `git grep` for every deleted symbol
  returns only the audit report and slice files
- pos: `repolens lens --lookup fetchWithCenterAccess` → "no function matching"
- edge: `favicon.ico` and the header logo are untouched; `repolens owners --check` still exits 0
