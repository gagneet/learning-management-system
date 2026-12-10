# REVIEW: children's cut, "Pip's first lesson" (67 s)

## Creative calls
- Storyline A, chosen by the owner; B ("The map of the week") and C ("What if the tutor was in your pocket?") were not built.
- Every screen is a real capture of the demo site (student.young@lms.com, Mia Chen, 1440 x 900, light theme), read-only. What
  pressing would have changed on the live site is animated over the captures instead: the started question card (labels and
  feedback wording from `lib/exercise-player.ts`, the question from the Year 2 "Halves and quarters" step in
  `lib/curriculum/maths.ts`), the "I'm stuck" pick, the "Your tutor knows. They are coming." button (`helpOpenText`, tier1),
  the "Your tutor replied" card (labels from the help request page; the reply text is illustrative), and the earned
  "Never Give Up" tile with "3 of 5 earned".
- The way into each screen is the button itself: the camera dives into the pressed button and its colour floods the frame
  (orange Start, red Help, yellow Stars). Pip shrinks into the button as it goes.
- The hint is acted out with 12 paper counters (halve, then halve again) so the wrong try teaches, not just the caption.
- The end card is the one line "Have a go. Help is one tap away." beside Mia's Home on a phone.

## Measured / looked at / not checked
- `npx hyperframes check --json`: no composition errors. The only errors are `audio_source_unreadable` because ffprobe is not
  installed on this machine (every audio file decodes in Chromium; peak times were measured that way and each effect is placed
  so its peak lands one frame after its picture).
- `snapshot --review` (beats, four seams, phone sheet) and extra frames at 1.0, 1.55, 2.4, 5.4, 8.6, 11.6, 13.6, 15.9, 16.2,
  22, 26.3, 41.2, 48.3, 49.3, 50, 61.5 s: looked at.
- Not rendered and not heard: the MP4 render needs FFmpeg (`sudo apt-get install -y ffmpeg`), which this session could not
  install. Loudness (`hyperframes audio`) is therefore not measured.

## Fixed in review
- Pip's tail ran into the caption at the counters (11.6 s, 13.6 s): Pip moved up to (1350, 700).
- The badge disc hid behind Pip's tail while carried: carried 118 px below Pip instead of 96.
- Overlapping squash/hop tweens at 1.1 s and 51 s, rotation overlaps at 5.7 s and 9.6 s: retimed.
- Dead stretch while the reply is read (34.9–39 s): Pip reacts with a hop at 37.4 s; the reply card and end title carry `data-hold`.

## Warnings kept on purpose
- `timeline_track_too_dense` on captions.html: one captions host holds all 15 groups, as the caption rules ask.
- `container_overflow` on #check-shot: the camera scale on the screen card; the card clips it as intended.
- `data-layout-ignore` on the open Help button text (white on #DA8680, 2.7:1: the app's own disabled style) and on the two
  page-scale replicas on the awards page ("Never Give Up", "3 of 5 earned"): they match the real page at 1:1 and the captions
  carry the words.

## Weakest shot and what more time would buy
- The Help reply (34–40 s) is the quietest stretch: a tutor avatar or the tutor's console from the other side would make
  "someone will help" land harder.
- The Quick Check question card is drawn in the app's style rather than captured; a seeded demo attempt in progress would let
  it be a real capture.
