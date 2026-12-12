# AUD-logic-1: claim only on open; current homework on Student Home

Status: In review: PR #248

## Goal
Two logic bugs from the performance audit (`reports/performance.md`, "outside this area" and P-L8 = AUD-performance-9).

## Findings (checked against master f45875c)
1. **Opening Assessor Home claims an item.** `AssessorQueue.tsx` selected `rows[0]` by default, and `MarkPanes` POSTs
   `/api/v1/marking-queue/claim` for whatever it shows. Just loading the queue took a draft `WorkMark` on the oldest
   item. Confirmed. The tutor's `TutorMarkingQueue.tsx` had the same default and the same effect, so it is fixed too.
2. **P-L8.** `lib/student-home-data.ts` read homework with `orderBy: { dueDate: "asc" }, take: 30` and no filter. Past
   30 assignments, current work and "Due this week" dropped off. Confirmed.

## Scope
- Both queues: the first row still shows on load, but only an opened item claims: a click, a link (`?item=` /
  `initialKey`), or the next item after **Release & next** / marking. `opened` prop on the mark pane gates the claim.
- Student Home: all open homework (not handed in, however overdue) plus anything due in the last 14 days; ordered
  open first (Postgres enum order) then soonest due; cap 30 kept. `HANDED_IN` exported from `lib/student-home.ts`.
- No schema change, no route change.

## Tests
`tests/api/marking-claim-on-open.test.ts` (effects run inline under SSR, fetch stubbed):
- Neg: loading either queue claims nothing.
- Pos: a link to an item claims that item (assessor and tutor queue).
- Edge: a link to an item no longer in the queue claims nothing; an item the viewer's role doesn't claim stays unclaimed.

`tests/api/student-home-homework-window.test.ts` (in-memory prisma honours where/orderBy/take):
- Neg: 40 old handed-in assignments don't hide a current one.
- Pos: "Due this week" counts current open work; recently handed-in work (14 days) still shows.
- Edge: an overdue not-started item older than 14 days still shows; 30 recent handed-in items don't push out open work.
