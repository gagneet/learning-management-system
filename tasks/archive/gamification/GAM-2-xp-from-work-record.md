# GAM-2 XP from the tutoring work record
Award from `lib/tutoring/work-record.ts` events, server-side, via `awardXP` with `sourceId` = the event id:
plan item completed (input), exercise submitted (scaled by score, once per exercise — re-attempts earn nothing new),
paper work marked, attendance PRESENT, homework submitted on time. Amounts only in `lib/config/gamification.ts`.
Tests: negative (other centre, non-student, retry), positive (each event once), edge (score 0/100, late homework, ABSENT→PRESENT correction).
