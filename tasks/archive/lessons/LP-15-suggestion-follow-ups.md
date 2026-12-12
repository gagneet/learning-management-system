# LP-15 Lesson suggestions: tell people, and list a tutor's own

**Status (2026-12-11):** Done (2.8.0, PR #211). Follow-up from LP-5c (2.7.0). Also listed as NOT-9 in `tasks/notifications/`.

## Decisions (2026-12-11, built)
- Who decides = `canDecideSuggestion` (`lib/curriculum/lesson-suggestions.ts`): `APPROVAL_APPROVE` and may edit the
  centre's lessons. The approve and reject routes, Approvals ("Waiting for a supervisor or centre admin") and the arrival
  notice all use it. Before this a finance admin (who holds `APPROVAL_APPROVE`) could accept a suggestion; now 403.
- Arrival: `LESSON_SUGGESTION_RECEIVED` to every active decider whose `centerId` is the suggestion's centre (a super admin
  of another centre is not told). Decision: `LESSON_SUGGESTION_DECIDED` to the tutor, sent after the atomic PENDING flip,
  so once; the reason is `ApprovalRequest.comment` (no schema change). Expiry sends nothing.
- Tutor view: `/dashboard/tutor/suggestions` (own `requestedById`, session centre), linked from the Plan panel and the
  Suggest page; the decision notification links to the item there (it still works when the lesson is switched off).
- Edge, lesson switched off before the decision: accept is refused (400, "Decline it instead", nobody told); decline works
  and tells the tutor.

## Goal
- A leader who can decide a lesson suggestion is notified when one arrives (`notify()`, link to Approvals).
- The tutor is notified when it is accepted or declined, with the reason.
- Tutors see their own suggestions and their status (a short list on the lesson's Plan panel or the tutor's Approvals view).

## Tests
- Negative: no notification to people in another centre or roles that can't decide; a tutor never sees another tutor's suggestions.
- Positive: arrive → leaders notified; accept/decline → the tutor notified once.
- Edge: a suggestion on a lesson that was switched off before it was decided.
