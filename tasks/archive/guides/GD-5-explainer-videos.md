# GD-5 Animated explainer videos

**Status (2026-12-10):** Done: storyline A built and rendered (children 67 s, parents 89 s, 1920×1080, 30 fps); MP4s attached to the GitHub release, sources in `media/explainers/`.

## Goal
Two short animated videos, made with HyperFrames (HTML rendered to video), each following the guided tour for its audience:

| Video | Audience | Length | Characters |
|---|---|---|---|
| "Learning with AetherLearn" | Children 5–13 (and 14+ can watch) | 60–75 s | A young guide character and a small sidekick, original designs, bright and friendly |
| "Your child's tutoring, at a glance" | Parents | 75–90 s | A calmer parent-and-child pair; the same sidekick appears once to tie the two films together |

Both show real AetherLearn screens (from GD-4's screenshots or a capture of the demo site) inside the animation; characters
are drawn only where there is nothing real to show.

## Scope
- Source in `media/explainers/<video>/` (HyperFrames project: `index.html`, `compositions/`, `assets/`); the rendered MP4s
  are attached to the GitHub release (not committed: binaries do not belong in git) and linked from the guides and `/docs`.
- Music and sound on visible actions; captions on, so the films work muted; no voiceover unless asked.
- Original characters only: no likeness of any existing cartoon, brand or mascot.

## Acceptance
- Each video follows its tour's stop order and uses on-screen labels exactly as the app shows them.
- `npx hyperframes check --json` clean; reviewed frame by frame before the delivery render.

## Tests
- Negative: no stop shows production data (only seeded demo names).
- Positive: both renders play to the end at 1920×1080, 30 fps.
- Edge: captions stay inside the title-safe area at phone playback sizes.
