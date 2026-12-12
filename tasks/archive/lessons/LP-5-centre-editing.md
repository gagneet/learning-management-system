# LP-5 Copy, edit and write lessons for a centre

**Status (2026-12-10):** Done (2.7.0): LP-5a copy, edit and revert (PR #201), LP-5b write a new lesson (PR #204), LP-5c tutor suggestions (PR #205). Decision 1 settled: leaders edit, tutors suggest (`../DECISIONS-2026-12-10.md` item 4). Follow-up: LP-15.

## Built (LP-5a)
- `lib/curriculum/centre-lessons.ts` (rules: `copyContentData` with a `copiedFrom` marker and plan fingerprint,
  `platformChanged`, `rewordQuestions`, `parseCentreLessonInput`, `blankPlan`, `questionWording`) and
  `centre-lessons-db.ts` (`copyLessonToCentre`, `saveCentreLesson`, `removeCentreLesson`, `editorCentre`).
- Routes `POST`/`DELETE /api/v1/lessons/[lessonId]/centre-copy`, `PUT /api/v1/lessons/[lessonId]/plan`; page
  `/admin/assessments/[levelId]/lessons/[lessonId]` (reached from the level's **Lessons** tab); `LessonPlanEditor`.
- Found while building: the slice assumed a copy only needed the plan. The Quick Check belongs to the lesson row
  (`Exercise.ageLessonId`), so a copy copies its exercises too, else the copy has no Quick Check and completions against
  the platform lesson are refused once the copy supersedes it (`isEffectiveForCentre`). Upcoming TODO plan items move to
  the copy (and back on revert). Revert switches the copy off (`isActive`), never deletes it. The copy does not take the
  platform lesson's `skillStepId` (step pages find the platform lesson and resolve the copy through
  `effectivePlanLessons`).
- Fixed on the way: `GET /api/v1/assessment-levels/[id]/lessons` did not filter `isActive`, so a switched-off copy would
  have hidden the platform lesson; the student lesson preferred the platform Quick Check over the copy's.

## Goal
A supervisor or centre admin can copy a platform lesson to their centre and change its plan, Quick Check wording and
resources, write a new lesson for a level, and go back to the platform version. Tutors send a suggestion (if decision 1
stands) that a leader accepts or declines.

## Scope
- Reuse the centre-authored path: `POST /api/v1/assessment-levels/[id]/lessons` and `lib/academic/curriculum.ts` (function
  lens on both before editing). Add **Copy to my centre**, **Edit plan** and **Use the platform version** on the lesson.
- Editor: a form over the `LessonPlan` fields (lists as add/remove rows), validated with `parseLessonPlan` on the server.
- Suggestions: a `ROLE_CHANGE`-style approval kind (`LESSON_SUGGESTION`) carrying the proposed plan; accepting writes the
  centre copy.
- Every create, update and revert audited (`auditUpdate`, `clientIp(request)`); centreId from the session only.

## Acceptance
- A centre's copy is used everywhere for that centre (LP-2, LP-3, LP-4, readiness counts in `withLessonsRequired`), and no
  other centre is affected.
- Reverting removes the centre copy; work already marked against it keeps its record.

## Tests
- Negative: tutor cannot edit directly (if decision 1 stands); a centre admin cannot edit another centre's copy or the
  platform lesson; invalid plan refused with field errors; centreId in the body ignored.
- Positive: copy → edit → shown to that centre's tutor and student; suggestion → accept → applied; audit rows written.
- Edge: platform plan changes after a centre copied it (the copy is kept, the editor shows "platform version changed");
  a new centre-written lesson changes the level's lesson count for promotion readiness.

## Built (LP-5b)
- **Write a new lesson** on the level's **Lessons** tab (leaders; not the super admin, whose lessons are platform ones):
  page `/admin/assessments/[levelId]/lessons/new?subject=…`, the next free number (`nextLessonNumber`), the plan editor
  posting to the existing `POST /api/v1/assessment-levels/[id]/lessons`, which now validates a plan with
  `parseLessonPlan` and reactivates a switched-off row. **Remove this lesson** reuses `DELETE …/centre-copy`.
- A centre-written lesson has no Quick Check (the slice did not ask for one); linking exercises stays on the level page.

## Built (LP-5c)
- `ApprovalType.LESSON_SUGGESTION` (migration `20261215090000_lesson_suggestion`, additive). `POST
  /api/v1/lessons/[lessonId]/suggestions` (TEACHER, ASSESSOR) stores `{ lessonTitle, title, plan, quickCheck?, note? }`.
- The approve route checks the suggestion still fits (`prepareSuggestion`) before flipping, then `applySuggestion` writes
  the centre copy (copying the platform lesson first); the reject route declines unchanged. Approvals shows the plan.
- Tutor page `/dashboard/tutor/lessons/[lessonId]/suggest`, reached from **Suggest a change** in the **Plan** panel.
- Not built (follow-ups): a notice to leaders when a suggestion arrives and to the tutor when it is decided (Approvals
  shows the pending count); a tutor's list of their own suggestions.
