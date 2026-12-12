# AUD-ui-6: Group goals (tutor screen) (simplify M1)

Status: Done (2.11.0, PR #240)

## Goal
A tutor sets this week's shared goal for one of their classes from the app and sees the class's progress. Owner decision
(AUD-simplify-3): the feature is required, so build the screen.

## Findings (verified against master 2.10.0)
- **M1** confirmed: nothing in the app called `POST /api/v1/group-goals`; only the seed wrote a `GroupGoal`. Students already
  saw the goal (**Our group goal** on the 9–13 Home).
- **The brief was wrong on the model.** A group goal is not one `StudentGoal` per student: `GroupGoal` is one shared number
  per class (`ClassCohort`) per week ("Master 12 lessons together"); progress is the lessons the class's members master
  that week (`groupGoalProgress`). It has nothing to do with `student-goals`. Kept as is; no schema change. A session's
  "group" is its class (`Session.classId`); a session without a class has no group goal.
- The route predated the current rules:
  - Role list by hand (`SETTERS`), not `lib/rbac.ts`.
  - A tutor could set a goal for **any** class in the centre, not only their own.
  - A finished or cancelled class, and an empty class, were accepted.
  - Students were never told; members were not checked against `studentReadWhere`.
  - Audit always said `UPDATE` (it was an upsert), with no before state.
  - The week was Monday 00:00 **UTC** (11 am Monday in Sydney): Monday morning still counted as last week, for both the goal
    and the lessons counted towards it. Dropped class members and switched-off students counted.

## Decisions
- `Permissions.GROUP_GOAL_SET`: centre admin, supervisor, tutor (super admin has all). Centre from the session (none → 403).
- A tutor's own class: they teach it (`ClassCohort.teacherId`) or run one of its sessions that isn't cancelled. Leaders: any
  class in their centre. Otherwise `404`.
- Members = `ClassMembership.status ACTIVE` and `deactivatedAt: null`. None → `400`. Any of them outside the caller's
  `studentReadWhere` (centre switch on) → `403` (the class is the tutor's own, so this probes nothing).
- Week = Monday to Sunday in the centre's zone: `centreWeek(now, tz)` in `lib/rewards/weekly-run.ts` (`key` = that Monday's
  date, stored in `weekStart`; `from` = Monday 00:00 local, counting starts here). Replaces the UTC `weekStart`.
- Create vs change: `201` + audit `CREATE` + one `GROUP_GOAL_SET` per student (link `/dashboard/student`); a change in the
  same week: `200` + audit `UPDATE` with the old title and target, nobody told again.
- **Parents are not told.** Unlike homework (NOT-11), a group goal asks nothing of the family, would arrive every week per
  class, and parents have no screen that shows it.
- Screen: the tutor's session page (`/dashboard/tutor/sessions/[id]`), under **Plan summary**, card **Group goal: [class]**
  when the session has a running class and isn't cancelled: progress meter (done of target, days left) and the form
  (`components/rewards/GroupGoalForm.tsx`: **Goal**, **Lessons to master together this week**, **Set a group goal** /
  **Change the goal**). The session page is reached from Today's Sessions and My Sessions, so no new menu card.

## Scope
- `lib/rbac.ts`, `lib/notifications.ts` (+ `components/notification-icons.ts`), `lib/rewards/weekly-run.ts`,
  `lib/rewards/load.ts` (`groupGoalForClass`; `groupGoalForStudent` takes the centre zone), `lib/student-home-data.ts`
- `app/api/v1/group-goals/route.ts`, `components/rewards/GroupGoalForm.tsx`, `app/dashboard/tutor/sessions/[id]/page.tsx`
- `prisma/seed-demo-extras.ts` (seeded goal uses the centre week)
- Docs: tutor guide, api.md, notifications README, CHANGELOG

## Tests (`tests/api/group-goals.test.ts`; week test in `rewards-mastery.test.ts`)
- Neg: student, parent, assessor, finance admin, no centre → `403`; `centreId` in the body, bad title or target → `400`;
  another tutor's class (or another centre's) → `404`, and the lookup is centre + (teaches it or a non-cancelled session of
  it); a finished or cancelled class → `409`; a member the tutor may not read → `403`. Nothing written in each case.
- Pos: new goal for the centre's Monday (Sydney Monday 08:00 = Sunday UTC), audit `CREATE` with the IP, one notice per student.
- Edge: a second POST in the week updates, audits before/after, tells nobody; two first saves at once → the loser gets `409` (unique key, P2002), no audit or notice; dropped and switched-off members are filtered
  out; an empty class → `400`; a supervisor isn't limited to own classes; `centreWeek` days left and zones.

## Not done
- No leader screen: centre admins and supervisors can use the route, but the card is on the tutor's session page only.
- The 5–8 and 14+ Homes don't show the group goal (unchanged; only the 9–13 Home does).
- No migration. No re-seed needed (the seeded goal's week key is the same except on a Monday morning before 11 am Sydney).
