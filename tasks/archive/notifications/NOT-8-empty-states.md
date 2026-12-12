# NOT-8 Empty-state wording

**Status (2026-12-10):** Done (2.7.0, PR #200).

What the code said: no "Oops" or "Sorry, no" was left, and most of the ~85 lines already used `text-ink-2` and
"No X yet.". Seven were faint grey (`text-gray-400/500`) or lacked a full stop, and two told a tutor to "Use the
placement API". The scan (`tests/api/empty-states.test.ts`) also refuses faint-grey empty lines and API jargon.
`text-ink-3` stays allowed (it passes 4.5:1).

## Goal
Every empty area says "No X yet." and offers the next step, in `text-ink-2`.

## Scope
- Lists already use `components/list/EmptyState.tsx`. Sweep the ~85 hand-written "No … yet" lines outside lists for
  wording (no blame, no "Oops"), colour (`text-ink-2`, not `text-gray-500`) and a next-step link where one exists.
- No new component: a paragraph is enough.

## Tests
- Static scan: no "Oops" or "Sorry, no" in `app/` or `components/`.
