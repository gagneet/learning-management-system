# WF-11: One owner per item to mark; the right rubric (in progress: branch wf-11-marking, 2026-12-08)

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

**Decision (default taken 2026-12-08, the simple rule)**: who marks what. A simple rule: auto-marked online work goes to the tutor for a check; paper, promotion tests and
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

**Rule as built** (`lib/marking/ownership.ts`, pure; DB side `lib/marking/ownership-db.ts`)
- Owner: no ASSESSOR user in the centre → Tutor; else paper and promotion tests → Assessor; a lesson or homework with a draft
  flagged for moderation → Assessor; other lessons and homework (online, mostly auto-marked) → Tutor
- Who may mark: the owner role (TEACHER for Tutor, ASSESSOR for Assessor); a centre admin, supervisor or super admin may mark either
- Tutor queue lists only Tutor-owned items; an assessor's queue lists only Assessor-owned items; leaders see every item with its owner
- Claim: opening an item (owner role only) saves an empty draft `WorkMark` (`POST /api/v1/marking-queue/claim`); a draft by someone
  else holds the item ("Being marked by …", read-only) while that person may still mark it under the current owner, so a draft left
  by a role that lost the item (e.g. the centre gained an assessor) does not block the new owner, who takes it over on opening
- Tutor marking routes (lesson completions, homework PATCH, paper PATCH) refuse an Assessor-owned item (403) or one held by someone
  else (409), and clear the claim when the tutor marks it; the assessor route refuses a Tutor-owned item for an assessor (403) and a
  held item (409)
- Rubric: the lesson's strand (`strandArea`; or a title naming comprehension → Reading) first, then the subject
- Auto-marked items (an auto score recorded): the rubric is optional; release needs feedback, and an unscored rubric releases the auto score
- The assessor's work pane shows the same `AttemptReview` as the tutor's, times in the centre's zone

**Not done**: stale claims never expire (a leader can still mark; add an expiry if this bites); the console paper form shows a
note instead of the form when the assessor owns paper.
