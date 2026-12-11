# AUD-ui-5: Edit a Level Test (simplify M1, AUD-simplify-3)

Status: Done (2.11.0, PR #242)

## Goal
Centre leaders and the super admin can change a Level Test (`AgePromotionTest`) on screen, under the curriculum
ownership rules of `lib/academic/curriculum.ts`, without touching results already recorded.

## Findings (verified against master 2.10.0)
- `PATCH /api/v1/promotion-tests/[id]` had no caller (simplify M1). It already checked `PROMOTION_TEST_CREATE`,
  `canEditCurriculumRow` and audited with `clientIp`.
- **Gaps fixed:** questions were only checked to be a non-empty array, so a `hint`/`explanation` (answer-key fields
  students would read) could be saved; `passingScore` 0 was allowed; `totalMarks` could disagree with the questions'
  marks (the auto-marker divides by `totalMarks`); excellence could sit under the pass mark; any unknown key was ignored;
  another centre's test returned 403 (now 404, like GET); a leader could not edit the platform test at all.
- The level page (`/admin/assessments/[levelId]`, Promotion Tests tab) listed tests with no way to edit.
- Lessons use an explicit "Copy to my centre" (`copyLessonToCentre`, LP-5) because a lesson copy also copies its
  Quick Check and re-points plans. A test has no such dependants, so editing the platform test as a leader makes the
  centre copy in the same request (no shared helper to reuse).

## Scope
- `lib/academic/level-test-edit.ts`: `validateLevelTestEdit` (whitelist of fields, `questionsError`, pass mark 1–100,
  excellence ≥ pass, time limit 1–300, total marks = questions' marks), `changesResult`.
- Route PATCH: 404 for another centre's test; platform test → SUPER_ADMIN in place, centre user → centre copy (created,
  or the switched-off copy brought back, active; `isActive: false` refused there); 409 when a result-deciding field
  changes while an attempt is `PENDING` and ungraded; audit create/update with the client IP, questions never logged.
- Screen: **Edit** on each test of the Promotion Tests tab (`LevelTestEditForm.tsx`), for super admin (platform tests)
  and leaders (their centre's tests; the platform test saves as **Save as my centre's copy**).
- Guides (super admin, centre admin, supervisor), API reference, CHANGELOG.

## Tests (`tests/api/level-test-edit.test.ts`)
- Neg: 401; 403 for parent, student, finance admin, assessor, and a leader with no centre; 404 for another centre's
  test; 400 for a question with a hint, a body naming `centreId`, a body that isn't JSON, a leader switching off the
  platform test; 409 when the questions or marks change with an attempt waiting; 409 (with `copyId`) when a leader
  edits the platform test but the centre already has an active copy.
- Pos: super admin edits the platform test in place (audit with IP, before/after); a centre admin's edit of the
  platform test creates the copy with the centre from the session and leaves the platform row alone; a supervisor's edit
  brings back a switched-off copy; a centre's own test edited in place (questions never in the audit).
- Edge: bringing back a switched-off copy with an attempt waiting is 409 (it resets the copy's questions); pass mark 1 and 100 allowed, 0/101/70.5 refused; total marks recomputed and a mismatch refused; a pass mark
  over the current excellence mark refused; a paper-marked question with no answer allowed; a title edit with an
  attempt waiting goes through; attempts are never written.

## Left for the owner
- `PROMOTION_TEST_CREATE` is also held by `TEACHER`, so a tutor can edit (or copy) a test through the API, as with
  POST today. The screen is leaders and super admin only. Say if tutors should lose the permission.
- The existing **Add Promotion Test** form sends no questions, so the POST always answers 400 (and reads `created.id`
  where the route returns `{ data }`). Pre-existing; not fixed here.
- Overlap with AUD-logic-2 (paper-marked tests): marking a waiting attempt will read the test's pass mark, which is
  why those fields are frozen while an attempt waits.

## Owner decision (2026-12-11)
Tutors keep the permission to edit and copy Level Tests through the API (`PATCH /api/v1/promotion-tests/[id]`, as for POST): confirmed. The edit screen stays for leaders and the super admin.
