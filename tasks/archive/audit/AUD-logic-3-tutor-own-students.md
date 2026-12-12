# AUD-logic-3 Tutors read only their own students, when the centre says so

**Status (2026-12-11):** Done (2.10.0, PR #237) (branch `aud/logic-3-tutor-scope`). Was deferred; built after the owner's decision.

**Owner decision (2026-12-11):** "Tutor can see every student's homework and profile, but this can be restricted per
centre by the Supervisor to see only their own." So: a per-centre switch, `Center.settings.tutorsSeeOwnStudentsOnly`,
**off by default** (tutors read every student in the centre, today's behaviour, and now the record page too). On: a
TEACHER reads only their own students. Centre admins and supervisors change it (Centre Settings → **Staff access**,
permission `TUTOR_STUDENT_SCOPE_MANAGE`), audited with the client IP. No migration.

Answers to the questions below: (1) a past session counts for ever and (2) a cover tutor booked into one session gets
the student: the current `tutorStudentWhere` rule, unchanged. (3) The assessor stays centre-wide, as do centre admins,
supervisors and super admin.

Originally raised by AUD-ui-1 (PR #230): Amazon Q flagged that any tutor can list every homework in the centre through
`GET /api/v1/homework`.

## What was built
- Guard in `lib/tutor-student-access.ts`: `studentReadWhere(user)` (lists) and `canReadStudent(user, studentId)` (one
  student, false → 404), reading the switch once (`tutorsOwnOnlyFor`). Also covers students (self) and parents (children).
- Routes: homework list, student goals (+`[id]` GET/PATCH), tutor notes (+`[id]` GET), student traits, tutor stars,
  `/api/v1/assessments`, `/api/v1/students/[id]/assessments`, awards (redemptions), award redemptions (list, `[id]` GET and
  PATCH via `redemptionWhere`), promotion test attempts, bulk placements, `GET /api/academic/sessions/[sessionId]` (another
  tutor's session → 404 while on).
- Pages: student record (open to the centre while off; Checks, Set homework and Advance or repeat only for own students),
  assessment, report, promote, Assessment Grid, My Students search (whole centre while off), Rewards to hand out.
- Left as is (already own-only): session routes that check the session's tutor, `PATCH /api/catchups/[id]`, the marking
  queue, homework assign / Starting Point checks / a student's pass mark (`isTutorsStudent`). The planner's student picker
  stays centre-wide (booking a student is how they become the tutor's).
- `GET /api/v1/award-redemptions/[id]` tightened (gap from the #236 review): deciders and the student only.
- Tests: `tests/api/tutor-student-scope.test.ts`.

## Why
- Least privilege: a tutor needs the students they teach, not the whole centre. Today a tutor who opens the API (or
  a screen that doesn't check) sees other tutors' students: homework, goals, notes, assessments, traits.
- Privacy law and parent trust: student records are personal information about children. "Only staff who teach your
  child can see their record" is an easy promise to make to families once it is true; it is a question at go-live
  (see OPS-20, privacy claims).
- Consistency: some places already restrict and some don't, so the rule today depends on which screen you use.

## Why not now
- The demo centre has two tutors who share students, so nothing is visibly wrong.
- A narrower rule can lock tutors out in real situations that need a decision first: a cover tutor, a student who
  moved to another tutor, a catch-up run by someone else, a tutor reading history before their first session.
- Leaders (centre admin, supervisor) and the assessor must keep centre-wide access, so every route needs the
  role split, not one switch.

## What "own student" means (already defined)
`tutorStudentWhere(tutorId, centreId)` in `lib/tutor-students.ts`: in one of the tutor's courses, or booked into one of
their sessions that isn't cancelled. `isTutorsStudent()` in `lib/tutor-student-access.ts` is the single-student check.
My Students, the student profile page (`app/dashboard/tutor/students/[studentId]/page.tsx`), Starting Point checks,
mastery rules and the homework assign form already use it.

Decide before building:
1. Does a past session count for ever, or only within a window (e.g. the last 6 months)?
2. Cover: does booking a cover tutor into one session give them the student (yes under the current rule)?
3. The assessor stays centre-wide (marks everyone's work). Confirm.

## How
1. Inventory: every route and page a TEACHER can call with a student id or that returns student rows. Starting list
   (2026-12-11, routes that allow TEACHER and don't use the helper; check each, several are already scoped by the
   session they belong to):
   - Student records: `api/v1/homework` (GET list), `api/v1/student-goals` (+`[id]`), `api/v1/tutor-notes` (+`[id]`),
     `api/v1/student-traits`, `api/v1/tutor-stars`, `api/v1/students/[id]/assessments`, `api/v1/assessments`,
     `api/v1/awards`, `api/catchups/[id]`, `api/v1/promotion-tests/[id]/attempts`, `api/v1/student-placements/bulk`.
   - Session-scoped (probably fine: check they require the tutor's own session): `api/academic/sessions/[sessionId]/*`,
     `attendance/bulk`, `plan-items/[id]`, `sessions/by-date`, `sessions/manage`, `sessions/[id]/video/token`.
   - Marking: `marking-queue/claim`, `marking-queue/flag` (ownership rules in `lib/marking/ownership.ts`; leave as is).
   - Pages under `app/dashboard/tutor/**` that query students directly.
2. One guard: `tutorReadWhere(user)` / `canReadStudent(user, studentId)` next to `isTutorsStudent`, returning centre
   scope for leaders and the assessor and `tutorStudentWhere` for TEACHER. Every route above uses it; no hand-written
   role lists.
3. Answer for another tutor's student: 404 (as for another centre), so ids can't be probed.
4. Lists filter (fewer rows), detail routes 404. Screens that link to a student the tutor can't open must not show
   the link.

## Tests (write first)
- neg: tutor A reads tutor B's student's homework / goals / notes / traits / assessments → 404 or not in the list.
- neg: tutor with a cancelled session only → not their student.
- pos: tutor reads a student from their course; from a booked session; leaders and the assessor read any student
  in the centre.
- edge: cover tutor booked for one session; student moved tutors (old tutor keeps history? per decision 1);
  SUPER_ADMIN unchanged.

## Done when
Every route in the inventory uses the guard, the tests pass, `docs/api-reference/api.md` says "own students" for
tutors, and the tutor guide says what a tutor can see.
