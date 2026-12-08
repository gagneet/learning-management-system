# WF-11: One owner per item to mark; the right rubric (todo, needs a decision; corrected 2026-12-08)

**Correction to the first write-up**: I reported the writing rubric on maths lessons after opening only the first item. The code
chooses the rubric by subject (`rubricFor()` in `lib/marking/rubrics.ts`: Writing for English and spelling, Reading, Mathematics,
General), and a release happens at most once (`persistMark` in `lib/marking/claim.ts`), so two markers cannot both release.

**Seen, and still true**
- The same five items are in John Teacher's Marking queue and in the assessor's queue. A release is safe, but neither marker
  sees that the other has opened or drafted the item, so work can be done twice
- A reading-comprehension lesson in the subject ENGLISH gets the Writing rubric ("Position & purpose", "Reasons & evidence"…):
  the rubric follows the subject, not what the lesson asks for
- The tutor's view shows the student's answers against the key (`AttemptReview`); the assessor's shows only "Submitted online."
- Timestamps on the review are unzoned (WF-1 list)

**Decision needed**: who marks what. A simple rule: auto-marked online work goes to the tutor for a check; paper, promotion tests and
anything flagged goes to the assessor; a centre without an assessor sends everything to the tutor.

**Scope**: `lib/marking/*`, `app/dashboard/assessor`, `app/dashboard/tutor/marking`, `WorkMark`, rubric selection by subject/task type.

**Acceptance**
- Every queued item has one owner role, shown on the item; the other role sees it read-only or not at all
- Opening an item claims it (draft `WorkMark`), and the other queue shows "Being marked by …"
- Rubric follows the lesson's strand where it has one (reading comprehension → Reading), else the subject; an auto-marked item asks only for a score check and feedback
- The assessor sees the same answer review the tutor sees

**Tests**
- Negative: two markers releasing the same item → the second gets 409; a tutor cannot release an assessor-owned item
- Positive: routing rule per item type; centre with no assessor
- Edge: item reassigned after a draft exists; moderation (second marker) still works
