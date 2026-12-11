# AUD-ui-2: Rewards to hand out (reward redemptions)

Status: Done (2.9.0, PR #231)

## Goal
Centre staff hand out, or turn down, the prizes students choose with their Mastery points. Owner decision (AUD-simplify-3):
build a screen for every API-only feature. Report: `reports/simplify.md` M1 (`v1/award-redemptions` + `[id]` have no UI),
M4 (`awards/[id]/redeem` on the parallel `lib/api-middleware.ts` stack).

## Findings, checked against master (8eaedb8)
- PATCH `v1/award-redemptions/[id]` already had a conditional `PENDING` flip (no double processing), a once-only refund on
  reject (`refundXP`, keyed by the redemption) with stock restored, and audit with `clientIp`. Kept.
- Missing or wrong: a hand-written role array (TEACHER included) instead of `lib/rbac`; another centre's redemption gave `403`
  (tells it exists); no notification to anyone, either way; a rejection needed no reason; `any` in the list route.
- `awards/[id]/redeem` used `requireAuth`/`checkRole` (api-middleware) and `api-utils`; nobody was told a prize was waiting.
  Its "Insufficient XP" message reached students.

## Decisions
- **Who decides:** new permission `REWARD_REDEMPTION_DECIDE` for CENTER_ADMIN and CENTER_SUPERVISOR (SUPER_ADMIN has all).
  The student page says "collect it at the front desk", and a rejection gives points back: a desk decision, like a refund.
  Tutors no longer decide (no caller used it); "tutors for their own students" would need `tutorStudentWhere` scoping and
  is left out until asked for. **Superseded by [AUD-ui-2b](AUD-ui-2b.md):** tutors decide too (owner, 2026-12-11). `REWARD_REDEEM`: STUDENT (self) and CENTER_ADMIN (for a student at the desk).
- **Points on reject:** give back the spendable points spent, once (`refundXP`, `AWARD_REFUND` keyed by the redemption).
  Lifetime points were never reduced by redeeming, so nothing else changes. The prize's stock goes back up by one.
  Fulfil changes no points.
- **Reason:** required to reject (≤ 500), stored in `AwardRedemption.notes`, told to the student and parent.
- **Notices:** `REDEMPTION_WAITING` (actionable, in `SETTLED_TYPES`, settled in the decision transaction) to the centre's
  active admins and supervisors; `REDEMPTION_DECIDED` (student) and `CHILD_REDEMPTION_DECIDED` (parent), information.
- **Labels:** "Hand out" / "Turn down", matching the student's "Collected" / "Not approved".

## Scope
- `lib/rbac.ts` (2 permissions, `rolesWith`), `lib/notifications.ts` (3 templates), `components/notification-icons.ts`
- `lib/rewards/redemptions.ts` (`parseDecision`, `tellDesk`, `tellFamily`)
- `app/api/v1/award-redemptions/[id]/route.ts` (PATCH rewritten; GET cross-centre 404), `route.ts` (typed where)
- `app/api/v1/awards/[id]/redeem/route.ts` (rbac, tells the desk)
- Screen `app/dashboard/supervisor/rewards/page.tsx` + `components/rewards/RedemptionDecision.tsx`; Home card and crumb
- Docs: api.md, supervisor, centre admin, student and parent guides, notifications README, CHANGELOG

## Tests (`tests/api/award-redemptions.test.ts`)
- Neg: another centre's redemption → 404, nothing written; student, parent, tutor, finance admin → 403; already decided →
  409; lost race (flip matches 0) → 409, no refund, nobody told; reject with no reason → 400; parent/tutor can't redeem.
- Pos: fulfil → FULFILLED with `fulfilledAt`, desk notice settled, audit approve with centre, student and parent told once;
  reject → refund once with the redemption id, stock back, reason kept and told; redeem tells active admins and supervisors.
- Edge: prize archived after the request can still be handed out or turned down; student with no parent; page renders in
  centre time, marks an archived prize, empty state, Done tab without buttons, non-deciders redirected.

## Not done
- No `decidedAt` column: Done lists the latest 50 by request date and shows "Handed out <time>" from `fulfilledAt`.
- GET list route keeps its old filters (`fulfilled`); the screen reads Prisma directly.
