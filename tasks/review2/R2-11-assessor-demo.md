# R2-11: Give the assessor something to mark (todo, P2)

**Seen (Asha Patel)**: marking queue 0, promotion tests 0, moderation 0; the four turnaround charts are "—". The Home tile says
"Waiting past SLA now 1 · 4 in the queue" while the queue page says nothing is waiting. Rubrics are read-only (correct).
The role cannot be demonstrated or tested on the live site.

**To find**: where the Home tile's "4 in the queue / 1 past SLA" comes from versus the queue page's filter (likely all centres or
all work types against the assessor's own scope). They must use one query.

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
