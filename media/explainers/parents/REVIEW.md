# REVIEW: parents' cut, "Pip's first lesson" (89 s)

## Creative calls
- Storyline A's parents' cut: Kestrel, a calm upright violet kite, walks the parent tour in the storyline's order: choosing a
  password, the Overview, "Absent or late?", a session's page, Year levels, Payments. Pip from the children's film visits once
  at the end to tie the two films together. Storylines B and C were not built.
- Real captures (parent1@lms.com, Robert Johnson; child Jane Student, sibling Sophia Patel) for every app screen. Drawn only:
  the invitation email (subject and text from `app/api/v1/people/[id]/invite/route.ts`) and the /invite page (labels from
  `InviteForm`), because the link works once and cannot be captured read-only.
- "Absent or late?" was opened on the demo site (the dialog only; nothing inside it was pressed), so the dialog is real.
- A session's report: the seeded demo has no released session report, so the film shows the real session page (What they
  worked on, Notes from the tutor, Ask about this session) including "The tutor's report for this session isn't ready yet.",
  rather than inventing a report.
- Highlight rings in the parent violet point at what each caption names; Kestrel glides and points but never hops.

## Measured / looked at / not checked
- `npx hyperframes check --json`: no composition errors; the only errors are `audio_source_unreadable` (ffprobe missing on this
  machine; all audio files decode in Chromium, and effect peaks were measured there).
- `snapshot --review` and extra frames at 3.3, 8.7, 11.2, 17.6, 28.5, 36.9, 49, 64, 68.5, 74.5, 79, 87.5 s: looked at.
- Not rendered and not heard (FFmpeg is needed: `sudo apt-get install -y ffmpeg`).

## Fixed in review
- The invite scene was too fast to read: lengthened from 11 s to 13.5 s (film 86.5 → 89 s); the email lost its greeting line.
- Kestrel covered text on Levels, Payments, the Overview chips and the end line: moved to clear space.
- The end title broke as "…at / a glance": an explicit break after "tutoring,".
- Dead stretches on Overview, Levels and Payments: Kestrel nods, and the screen pages carry `data-hold` (deliberate reading holds).

## Warnings kept on purpose
- `line_unread` on the email body (25 words, 4.9 s): it is a prop; the caption carries the point.
- `timeline_track_too_dense` on captions.html (17 groups on the one captions host).
- `overlapping_gsap_tweens` on #kes-pos y at 0.30–0.44 s: Kestrel is off-screen then; harmless.

## Found while capturing (app, not film)
- At 390 px wide the parent header overflows: the child switcher, bell and avatar overlap the tab labels and the page scrolls
  sideways (page about 707 CSS px wide). The 5–8 student Home is also wider than the viewport (about 436 CSS px). The phone shots
  in both end cards are cropped to 390 px.

## Weakest shot and what more time would buy
- The session-report beat: with a released `SessionReport` seeded for one of Jane's past sessions, the film could show the
  report arriving (bell, then "What they worked on" with what happens next time and "Stars from the tutor:").
