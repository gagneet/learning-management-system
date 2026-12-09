# R2-11: Give the assessor something to mark (done in 2.2.0, PR #139, P2)

**Seen (Asha Patel)**: marking queue 0, promotion tests 0, moderation 0; the four turnaround charts are "—". The Home tile says
"Waiting past SLA now 1 · 4 in the queue" while the queue page says nothing is waiting. Rubrics are read-only (correct).
The role cannot be demonstrated or tested on the live site.

**Cause (found 2026-12-08, master at 2.1.0)**: the tile is not on Home; it is the "Waiting past SLA now · N in the queue" KPI on
**My turnaround** (`app/dashboard/assessor/turnaround/page.tsx:23-24`). Both pages call the same `loadQueue(centreId)`
(`lib/marking/load.ts`), which returns every markable item in the centre with its WF-11 owner. The queue page
(`app/dashboard/assessor/page.tsx:29`), the promotions page and `GET /api/v1/marking-queue` then drop items the viewer may not
mark with `visibleTo(role, owner)`; the turnaround page skips that filter. With an assessor in the centre, submitted online
level lessons and homework are owned by the tutor (`markOwner` in `lib/marking/ownership.ts`), so the seeded 4 tutor-owned items
(1 older than 48 h) appear on the tile and not in the queue. Not a centre leak: every query is `centreId`-scoped.
**Fix**: move the owner filter into the loader (`loadQueue(centreId, viewerRole)`, filtering with `visibleTo`) so the four
callers cannot disagree; the tile then reads 0 until the seed gives the assessor work.

**Scope**
- Seed (`prisma/seed-demo-term.ts`): 6–8 pieces of handed-in work across paper, homework and level lessons, ages spread so one
  is past the SLA; one sat promotion test awaiting marking; two released marks, one flagged for moderation; marks over the last
  four weeks so the turnaround charts draw.
- One owner for "what is waiting for this assessor" used by the tile and the queue (`lib/marking/*`).
- Depends on R2-1 for a promotion test to exist.

**Acceptance**
- After a seed the assessor has work in each tab and charts with data
- The Home tile and the queue page always give the same count
- Marking one item end to end (rubric, comment, release) moves it out of the queue, updates the student's lesson and notifies the tutor

**Tests**
- Negative: an assessor never sees another centre's work; a draft mark is not visible to student or parent
- Positive: queue count = tile count for the seeded data; release → turnaround chart gains a point
- Edge: item claimed by another assessor; moderation disagrees with the first mark; empty queue ("Nothing waiting" not a blank chart)

**Not done in this review**: a full marking run, because there was nothing to mark.

**Built** (branch `r2-11-13-demo-data`, one PR with R2-13)
- **One owner filter**: `loadQueue(centreId, viewerRole)` in `lib/marking/load.ts` now drops the items the viewer may not mark
  (`visibleTo`). Its four callers (queue page, promotion tests page, `GET /api/v1/marking-queue`, My turnaround) no longer
  filter on their own, so "Waiting past SLA now · N in the queue" and the queue page count the same items.
- **Seed** (`prisma/seed-assessor-work.ts`, called from `prisma/seed.ts` right after the term): 4 scanned papers waiting
  (60 h, 30 h, 20 h, 3 h: the 60 h one is past the SLA), a level lesson and a homework the tutor flagged for moderation
  (a tutor draft `WorkMark` with `moderation: true`, which makes them the assessor's under `markOwner`), one Level Test sat
  22 h ago (`AgePromotionAttempt` PENDING, auto-scored 80%), and 8 released paper marks two a week over four weeks (two
  past 48 h, one flagged for moderation). Each scan is a small PDF written to `UPLOAD_DIR/paper/<centre>/seed-paper-N.pdf`
  so the preview pane opens. After a seed: queue 7 (Paper 4, Online 2, Tests 1), Promotion tests 1, Moderation 3, charts
  drawn for four weeks.
- **Draft marks stay private**: students and parents never read `WorkMark`; they read the paper / homework / lesson record,
  which `saveMark` writes only on release. Tested: a draft save leaves the `PaperWork` record untouched.
- Tests: `tests/api/assessor-queue-owner.test.ts` (assessor vs leader filter, other centre never shown, no-assessor centre,
  flagged lesson moves to the assessor, tile = API count incl. past-SLA, draft not written through, empty queue says
  "Nothing waiting"), `tests/api/seed-assessor-work.test.ts` (one past SLA, a chart point on at least four of the last five
  weeks whatever weekday the seed runs, the PDF passes `sniffPaperType`, counts from an in-memory db).
- Not done: the end-to-end "mark one item, release, tutor notified" run needs the seeded site (Playwright against a seeded
  test database); "claimed by another assessor" and "moderation disagrees" are covered by the existing claim tests
  (`tests/api/marking-ownership.test.ts`, `marking-claim.test.ts`), not repeated here.

