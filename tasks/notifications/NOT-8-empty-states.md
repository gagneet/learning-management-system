# NOT-8 Empty-state wording

**Status (2026-12-10):** Todo (low priority).

## Goal
Every empty area says "No X yet." and offers the next step, in `text-ink-2`.

## Scope
- Lists already use `components/list/EmptyState.tsx`. Sweep the ~85 hand-written "No … yet" lines outside lists for
  wording (no blame, no "Oops"), colour (`text-ink-2`, not `text-gray-500`) and a next-step link where one exists.
- No new component: a paragraph is enough.

## Tests
- Static scan: no "Oops" or "Sorry, no" in `app/` or `components/`.
