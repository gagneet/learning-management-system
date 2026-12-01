# UX-6 Young-student band (5–8)

## Goal
Students aged about 5–8 can use their screens on a shared tablet without reading-heavy UI or fine motor precision.

## Scope
- Use the GAM-4 band helper (decision D4) to set `data-band="young"` on the student layout.
- Young band: primary actions ≥64px (≈2cm), one primary action per screen, picture + word labels (no abstract icons), status as big text not colour-only badges, no dragging anywhere.
- Help: one "I need help" button (no priority picker, no required message) on workspace and help page; optional message for 9+. Decision D1: student priority removed for all students; API keeps field for staff (default MEDIUM).
- Shared device: idle timeout (decision D6, default 10 min with 1-min warning, `role=alertdialog`, extendable — WCAG 2.2.1) signs the student out and returns to login.

## Out of scope
Audio instructions; separate young-band content.

## Acceptance criteria
- Young-band student pages pass touch-targets spec at 64px for elements marked `data-primary`.
- Help request from young band is one tap.
- Idle warning can be dismissed by one tap and is announced.

## Tests
Negative: young-band student never sees the priority select; band not derived from client input (server only); staff never affected by student idle timeout.
Positive: band young → workspace help button ≥64px and labelled with icon + text; one tap creates a PENDING request with priority MEDIUM.
Edge: student with no DOB/Year level → default 9+ band; timeout warning while typing a message keeps the draft after "Stay signed in"; a11y in 3 themes for both bands.

## Files likely touched
`app/dashboard/student/layout.tsx` (new or existing), `components/tutoring/StudentWorkspace.tsx`, `app/dashboard/student/help/StudentHelpClient.tsx`, `components/IdleSignOut.tsx` (new), `tests/young-band.spec.ts`.

## Dependencies
UX-5, GAM-4 band helper, owner decisions D1, D4, D6.
