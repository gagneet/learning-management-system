# AUD-ui-2b: Tutors hand out prizes too

Status: Done (2.10.0, PR #236)

## Goal
Owner decision (2026-12-11): "Tutors/Teachers should also be allowed to give rewards." AUD-ui-2 limited the decision on a
student's prize redemption (hand out / turn down) to centre admins and supervisors. Tutors get it too, on the same screen.

## Decisions
- **Permission:** TEACHER gets `REWARD_REDEMPTION_DECIDE` (`lib/rbac.ts`). `REWARD_REDEEM` is unchanged (tutors don't spend
  a student's points).
- **Scope:** any student in the tutor's centre, matching today's default that tutors see every student. The student filter
  lives in ONE place, `redemptionWhere(user)` in `lib/rewards/redemptions.ts`, used by `PATCH /api/v1/award-redemptions/[id]`
  (as `findFirst({ id, ...redemptionWhere })`, so out of reach = `404`) and the screen. AUD-logic-3's per-centre switch
  plugs in there (`{ student: tutorStudentWhere(user.id, user.centerId) }` when on).
- **Who is told (`REDEMPTION_WAITING`):** the centre's active admins and supervisors as before, plus the student's own tutors
  (`studentTutorWhere(studentId, centreId)` in `lib/tutor-students.ts`, the inverse of `tutorStudentWhere`: a course they
  teach the student is in, or a non-cancelled session they run the student is booked into). Not every tutor in the centre.
  The tutor's notice links to `/dashboard/tutor/rewards` (`data.tutor`). Settled for everyone told on the decision, as now.
- **Screen:** `/dashboard/tutor/rewards` and `/dashboard/supervisor/rewards` are thin pages over one server component,
  `components/rewards/RewardsToHandOut.tsx` (`basePath` keeps the tab links in the caller's area). Tutor menu card
  **Rewards to hand out**, crumb label.
- **Rules unchanged:** `409` on a second decision (and a lost race), a reason to turn down, points back once (`refundXP` keyed
  by the redemption), stock back, audit with `clientIp`, student and parent told.

## Scope
- `lib/rbac.ts`, `lib/rewards/redemptions.ts` (`redemptionWhere`, `tellDesk` adds the student's tutors), `lib/tutor-students.ts`
  (`studentTutorWhere`), `lib/notifications.ts` (link by recipient)
- `app/api/v1/award-redemptions/[id]/route.ts` (PATCH reads through `redemptionWhere`), `app/api/v1/awards/[id]/redeem/route.ts`
  (passes the student)
- `components/rewards/RewardsToHandOut.tsx` (moved from the supervisor page), `app/dashboard/{supervisor,tutor}/rewards/page.tsx`
- `components/dashboard/config/dashboardActions.ts` (tutor card), `lib/navigation.ts` (crumb)
- Docs: tutor, supervisor, centre admin and parent guides, api.md, notifications README, CHANGELOG

## Tests (`tests/api/award-redemptions.test.ts`)
- Neg: tutor in another centre → `404` (the read is scoped to their centre), nothing written; student, parent, assessor,
  finance admin → `403`; tutor's second decision → `409`, no refund; students and parents sent home from the tutor screen.
- Pos: a tutor turns a prize down in their centre: refund once, audited as the tutor, student and parent told; the tutor
  screen lists the centre's waiting prizes with Hand out / Turn down and tabs under `/dashboard/tutor/rewards`; menu card
  and crumb.
- Edge: the desk notice goes to admins and supervisors by role and to tutors only through `studentTutorWhere(student, centre)`
  (an OR of the two, nothing else); the tutor's notice links to the tutor screen; `redemptionWhere` is centre for staff and
  tutors, every centre for a super admin.

## Not done
- Tutors restricted to their own students: waits for AUD-logic-3's per-centre switch (deferred by the owner).
- No migration, no re-seed.
