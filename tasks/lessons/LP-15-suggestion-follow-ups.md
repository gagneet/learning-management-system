# LP-15 Lesson suggestions: tell people, and list a tutor's own

**Status (2026-12-10):** Todo. Follow-up from LP-5c (2.7.0). Also listed as NOT-9 in `tasks/notifications/`.

## Goal
- A leader who can decide a lesson suggestion is notified when one arrives (`notify()`, link to Approvals).
- The tutor is notified when it is accepted or declined, with the reason.
- Tutors see their own suggestions and their status (a short list on the lesson's Plan panel or the tutor's Approvals view).

## Tests
- Negative: no notification to people in another centre or roles that can't decide; a tutor never sees another tutor's suggestions.
- Positive: arrive → leaders notified; accept/decline → the tutor notified once.
- Edge: a suggestion on a lesson that was switched off before it was decided.
