# OPS-10 Moderation: the second marker isn't locked out; tutors can ask for a second opinion

**Status (2026-12-10):** Done (2.3.0, PR #161). Labels tutoring-core, bug; milestone 6 (Tutoring Core).

## Seen in the code (2026-12-10)
- Confirmed: one `WorkMark` per item. Assessor A saves a draft with **Send to moderation** ticked; `claimHolder` treats A's
  draft as a claim (A may still mark the item), so assessor B gets 409 "Being marked by A" from claim and marks, and the
  Moderation page's **Open in marking queue** leads to a read-only item.
- Released marks sent to moderation are already read-only (`persistMark` never touches a RELEASED row); the Moderation page
  says to talk to the marker. Kept.
- Tutor-flagged drafts (the demo data's lesson and homework) were never blocked: a tutor's draft holds nothing once the item
  is the assessor's.
- Tutors had no way to flag: the marks route needs `MARK_MODERATE` and `MARKING_QUEUE_VIEW`, which TEACHER lacks, and the
  tutor's own marking routes write the result directly. The model supports it (`WorkMark.moderation`, `markOwner` sends a
  flagged item to the assessor, `tutor-load` hides flagged items) and the demo data has two tutor-flagged items, so the
  tick box is added.

## Rule (smallest correct)
A draft sent to moderation holds nothing: anyone who may mark the item can open, adjust and release it. Opening it
doesn't take it over (`claimItem` → `claimed: false`), so the Moderation list still names the first marker until the
second marker saves. Known ceiling: two second markers at once aren't locked against each other (last save wins; release
is compare-and-set). A `moderatorId` column would fix that if it ever matters.

## Scope
- `Claim.moderation`; `claimHolder` ignores flagged drafts; `markState`, `load.ts` and `tutor-load.ts` pass the flag.
- `flagForModeration` (`lib/marking/ownership-db.ts`) and `POST /api/v1/marking-queue/flag`: tutor only, their own lesson or
  homework (`tutorMarkSource`), centre must have an assessor, not held by another tutor, not released; audited.
- Tutor marking panel: **Send to an assessor for a second opinion** (lessons and homework, only when the centre has an
  assessor) swaps the buttons for **Send to assessor**. No note field: `feedback` is the student's feedback and would be
  released with the mark.
- Guides: tutor (Mark work), assessor (Moderate another marker's work, Things to know). API reference.

## Tests (`tests/api/marking-ownership.test.ts`)
- Positive: a flagged draft by A doesn't hold against B; B's `markBlock` is null; opening doesn't update the draft; the
  tutor's flag updates their open draft or creates a flagged one; the route answers 200 and audits.
- Negative: an unflagged draft by another assessor still holds; a released flagged mark is 409; the flag route refuses
  non-tutors, paper, a `centreId` in the body, an item not in the tutor's queue (404), a centre without an assessor (409),
  an item held by another tutor or already released (409).
