# WEB-10 Real screenshots on the feature pages (with GD-4)

**Status (2026-12-11):** Todo; unblocked by OPS-3 using the demo database. Labels documentation, ux; milestone 7.

## Found
Four `ScreenshotSlot` placeholders (striped "Screenshot" boxes) on the feature pages; guides want the same pictures (GD-4).

## Scope
- During the OPS-3 run, Playwright captures the screens each feature page describes, at 1440 and 390 px, light theme,
  from demo accounts (made-up names only), into `public/screenshots/`.
- `ScreenshotSlot` takes `src` and `alt`; the placeholder stays only where no picture exists. `next/image` with width and
  height set (no layout shift); alt text says what the screen shows.
- One script re-takes them all, so a redesign doesn't leave stale pictures.

## Tests
- Negative: a slot without `src` still renders the placeholder.
- Positive: every feature page has images with non-empty alt.
- Edge: the dark theme shows the same light screenshot on a framed background.
