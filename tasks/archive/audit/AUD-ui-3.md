# AUD-ui-3: Prize catalogue

Status: Done (2.11.0, PR #241)

## Goal
Owner decision AUD-simplify-3 (2026-12-11): build a screen for every API-only feature. Students redeem Mastery points for
centre prizes (`Award`), but no screen managed the catalogue: prizes existed only through the seed and `/api/v1/awards`.
Centre admins and supervisors get **Prize catalogue** to add, edit, archive, put back and delete prizes.

## Findings (simplify M1, M4), checked against the code
- M1 (confirmed): `v1/awards` POST + `[id]` GET/PATCH/DELETE had no caller in the app.
- M4 (confirmed): `[id]` used the parallel guard stack (`lib/api-middleware` `requireAuth`/`checkCenterAccess`,
  `lib/api-utils`) with local role arrays; POST used a local array too.
- Also found: any TEACHER could create and reprice prizes; no validation beyond `xpCost >= 0` (0 points, decimals, strings,
  negative stock, any `imageUrl` accepted; name unbounded); POST wrote `user.centerId!` (null for a super admin without a
  centre); another centre's prize answered `403` (tells it exists); `GET [id]` showed redemptions of every student to any
  staff role (not `studentReadWhere`); students could open an archived prize; `DELETE` silently archived a chosen prize.
- Student prize shelf (`/dashboard/student/awards`, `/dashboard/student/gamification`) and redeem already hide or refuse
  archived prizes; now covered by a test.

## Decisions
- **Permission** `REWARD_CATALOGUE_MANAGE` (`lib/rbac.ts`): CENTER_ADMIN and CENTER_SUPERVISOR (and SUPER_ADMIN). Supervisors
  are in because they already hold `REWARD_REDEMPTION_DECIDE` and run **Rewards to hand out**; tutors are out (they decide
  redemptions since AUD-ui-2b but don't set prices). Owner may widen it.
- **Rules** in `lib/rewards/catalogue.ts`: `parseAward(body, partial)` (only known fields, so a body `centreId` can't move a
  prize), `catalogueWhere(user)` (own centre; super admin every centre).
- **Archive** = `isActive: false` via PATCH. **Delete** only when never chosen; otherwise `409` (the FK also refuses a race).
- **Screen** `/dashboard/supervisor/rewards/catalogue`: ListPage + ListToolbar (search, Show, sort) + DataTable + Pager +
  EmptyState; form card (add, or `?edit=<id>`); `AwardActions` with ConfirmButton; FormMessage; centre-time dates; info Banner
  when the prize shop is off. Menu card for centre admins and supervisors, link on **Rewards to hand out** for managers only,
  crumb under it.

## Scope
`lib/rbac.ts`, `lib/rewards/catalogue.ts` (new), `lib/list-specs.ts` (`AWARDS_SPEC`, `awardsWhere`),
`app/api/v1/awards/route.ts`, `app/api/v1/awards/[id]/route.ts`, `app/dashboard/supervisor/rewards/catalogue/page.tsx` (new),
`components/rewards/AwardForm.tsx` (new), `components/rewards/RewardsToHandOut.tsx` (link), `dashboardActions.ts`,
`lib/navigation.ts`; docs: centre admin, supervisor and tutor guides, api.md, CHANGELOG.

## Tests (`tests/api/awards-catalogue.test.ts`)
- Neg: tutors, assessors, finance admins, parents, students lack the permission; POST/PATCH/DELETE `403` for tutors, nothing
  written; bad name/points/type/stock/picture `400`; another centre's prize `404` (GET, PATCH); chosen prize DELETE `409`,
  nothing deleted or archived; tutors, students, parents sent home from the screen.
- Pos: POST `201` with the session centre (body `centreId` ignored), audited with the IP; archive via PATCH audited before →
  after; unchosen prize deleted and audited; the screen lists cost, stock, chosen, Edit/Archive; menu card, crumb, link.
- Edge: super admin without a centre `400`; partial PATCH keeps only fields sent, empty change `400`; stock `0` = none left,
  `null` = unlimited; `%`/`_` escaped in API and screen search; Archived filter shows Put back; `?edit=` reads within the
  centre; prize shop off explained; students never see an archived prize (GET `[id]`, shelf).

## Not done
- `lib/api-middleware.ts` / `api-utils` still serve `student-goals/[id]`, refunds reject and approvals approve/reject
  (AUD-simplify-6).
- No picture upload (a link only). No migration, no re-seed.

## Owner decision (2026-12-11)
Tutors don't create or reprice prizes: confirmed. They still hand them out (AUD-ui-2b).
