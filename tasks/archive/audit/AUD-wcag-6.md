# AUD-wcag-6: Media, motion and announcements (wcag M9, Low 7, Low 8, Low 9)

Status: In review: PR #270

## Goal
The explainer films have a text alternative, Pip stops moving by itself, a "done" message is announced, and the
read-aloud buttons say one thing at a time and stop talking when the page goes.

## Findings (verified against master 2.11.0)
- M9 confirmed: both films (`components/marketing/ExplainerVideos.tsx`) are music only, all their words are burned into
  the picture, and there was no transcript or `<track>`. The source is in the repo (`media/explainers/*/SPEC.md`, shot
  list, and `compositions/captions.html`, every caption with its time), so the transcript is written from that, not
  invented. No WebVTT file exists; the captions are burned in, so `EXPLAINER_*_CAPTIONS` stays unset.
- Low 7 confirmed: `.pip-flutter` and `.pip-tail` ran `infinite` (reduced motion already turned them off).
- Low 8 confirmed: a done `FormMessage` mounted with its text already inside. Two callers also hid the whole node
  behind a condition (`TutorConsole` star message, `ForgotForm`).
- Low 9 confirmed: both read-aloud buttons swapped their name and set `aria-pressed`; the young one never cancelled
  speech on unmount.

## Scope
- `TRANSCRIPTS` in `ExplainerVideos.tsx`: per film, time, what the picture shows, and the on-screen words. Each video
  gets a "Read what the film shows" `<details>` after its `<figure>` (extended text alternative, 1.2.3 and 1.2.5).
- Pip: flutter runs once (5 s), the tail twice (4.8 s), `both` fill; no pause control needed under 2.2.2.
- `FormMessage tone="done"` with no text renders an empty, zero-size `role="status"` node; callers keep it mounted.
- Read-aloud: `aria-pressed` removed (the label swap stays); the young button cancels speech on unmount and text change.

## Not done
- `InviteOutcome` (`app/admin/users/PeopleForms.tsx`) still mounts with its result (error, done or link); it appears
  under the button that caused it. Left as is: changing it means a persistent region around three outcomes.
- No WebVTT `descriptions` track: the transcript covers 1.2.5 as the extended text alternative.

## Tests (`tests/api/wcag-media-motion.test.ts`)
- Neg: every rendered `<video>` has a "Read what the film shows" `<details>` right after its `<figure>`; no Pip rule is
  `infinite`; no `aria-pressed=` on either read-aloud button; an empty error `FormMessage` still renders nothing.
- Pos: every caption in each film's `captions.html` is in its transcript (re-cut a film and the test says what is
  missing); each Pip animation's duration × count ≤ 5 s; callers don't put a done `FormMessage` behind `&&`.
- Edge: the end card line is in the transcript and times run in order; Pip still off under reduced motion; an empty done
  `FormMessage` is `<p role="status"></p>` and the text arrives in the same node; the young button's unmount cleanup
  calls `speechSynthesis.cancel()`.
