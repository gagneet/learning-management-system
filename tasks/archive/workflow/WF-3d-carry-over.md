# WF-3d: Continue next time: unfinished work carries over (done, unreleased)

Part of [WF-3](WF-3-end-of-session.md). Design: `docs/research/session-close-and-resume.md` §2, §3.
Decision 6 (2026-12-08): carried work goes **automatically** into the student's next booked session, first in the plan.

## Goal

Nothing a student started is lost when a session ends: the lessons the tutor marked **Continue** in the wrap-up start the
student's next plan, labelled "Carried over from Tue 8 Dec" for the tutor.

## Changes

- `SessionPlanItem.carriedFromId` (self relation, SetNull; migration `20261208160000_plan_item_carry_over`).
- `lib/tutoring/carry-over.ts`:
  - **Waiting work**: TODO / IN_PROGRESS items of the student's Completed sessions in the centre whose wrap-up outcome for that
    item's lesson is Continue, and not already carried into a session that is still on (a copy in a Cancelled session leaves the
    item waiting).
  - `carryOverInto(enrolment)`: copies waiting items first in the plan (same kind, title, minutes, exercise, lesson; TODO),
    renumbers the plan and keeps its first start minute (the student's staggered start).
  - `carryAfterWrapUp`: on saving a wrap-up, untouched copies made earlier from those enrolments (TODO, in a Scheduled or Live session)
    are taken back first (the outcome may have changed), then each student's waiting work goes to their next booked session
    (Scheduled, in the future, same centre). With none booked, it waits.
- `generateSessionPlans`: each new plan pulls the student's waiting work (so a session booked later still gets it).
- A copy not finished again and marked Continue again is carried again, linked to the copy it came from.
- Plan locked: once a Completed session's wrap-up is saved, `PATCH /api/academic/plan-items/[id]` refuses changes (409); the
  plan is what the outcome and carry-over were built from. (Open item from the WF-3 first step.)
- Tutor's session page (`PlanEditor`): "Carried over from Tue 8 Dec" beside a carried item.

Not done: "send as homework instead" (the tutor can Skip a carried item; a homework button can follow with WF-3f/WF-14).

## Tests (`tests/api/carry-over.test.ts`, written with the code)

- Negative: an item whose lesson's outcome is Advance or Repeat is not carried; nothing waiting → no writes; no next session →
  the work waits; the plan of a wrapped-up Completed session cannot change.
- Positive: Continue items copied first, linked, renumbered from the plan's first start; wrap-up save carries in the same
  transaction; a newly planned session pulls waiting work after its plan is created.
- Edge: saving the wrap-up again takes back untouched copies before carrying by the new outcome; "Other work" (no lesson)
  matches the outcome with no lesson; a copy in a Cancelled session leaves the item waiting.
