# AUD-performance-4: Tutor Home query shape (P-M5, P-M6, P-L5 part)

Status: In review: PR #264

## Goal
Tutor Home (`getTutorMyDayData`, server render and the 60 s poll) reads only what it shows. Same numbers on screen.

## Findings (verified against master fdc3c3e)
- P-M5, confirmed: today's sessions used `include`, so every Session column, every enrolment row with the student's
  email and avatar, and `attendanceRecords` (unused) went into the poll. The view reads 8 session fields and the seat
  count. Help requests also came back with every column (`responseText`, `slaDueAt` …) and the student's avatar.
  This week's sessions loaded enrolment ids only to count them.
- P-M6, confirmed: "Absent last session" (`flagCountsSelect`, shared by Home and My Students) read every attendance row
  of every student in the tutor's sessions, because Prisma applies the nested `take: 1` per student in memory.
- P-L5 (part): numeracy placements waited for the student list. Now one query by relation (`tutorStudentWhere`), in the
  same `Promise.all`. The timezone read stays first (the day range needs it).

## Scope
- `lib/academic/tutor-actions.ts`: `select` for today's sessions (8 fields + `_count.studentEnrollments`) and help
  requests (id, time, message, student name, exercise title, session title); `_count` for this week's sessions;
  numeracy in parallel, filtered by `student: tutorStudentWhere(...)` in the centre.
- `lib/tutor-students.ts`: `ABSENCE_WINDOW_DAYS = 56`; the absence row is the tutor's newest session that started in
  the last 8 weeks. A student whose last session with the tutor is older shows no "Absent last session" flag (Home and
  My Students alike).
- `MyDayView`: seat count from `_count.studentEnrollments`.
- Student access unchanged: the student list is still `tutorStudentWhere` (own students).

## Tests (`tests/api/tutor-home.test.ts`, mocked Prisma)
- Neg: no `include`; the today, week and help selects name no `email`, `avatar`, `metadata` or `attendanceRecords`.
- Pos: seat counts today and this week come from `_count`; the existing tile tests (sessions, help, marking, need
  attention) pass unchanged.
- Scope: numeracy filters on the centre, Maths and `tutorStudentWhere(tutor, centre)`.
- Edge: absence window is the tutor's sessions from now − 56 days, newest first, one row; no row → no flag; a day with
  no sessions and no students gives zeros and an empty chart.
