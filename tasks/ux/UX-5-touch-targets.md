# UX-5 Touch-target pass

## Goal
Every control works by tap on a tablet: ≥44×44 CSS px targets, no hover- or `title=`-only information, no dragging-only or `div`-click controls.

## Scope
- Baseline: buttons and non-inline links `min-h-11` (44px) and `min-w-11` for icon buttons, ≥8px spacing; badge-style buttons get padding, not just text.
- Fix listed offenders (research §2.3–2.5): `PlanEditor.tsx:34`, `AttendanceMarkingClient.tsx:334`, `MyDayClient.tsx:144/199`, `AssessmentGridClient.tsx:694,721`, `StudentAssessmentClient.tsx:185`, `ClassAssessmentClient.tsx:171,612`, `NotificationBell.tsx:103,111`, fees status chips, `ParentAssessmentClient.tsx:353` (+ `aria-expanded`), `LessonDetailClient.tsx:277,299`.
- `MultiStudentSessionPage.tsx:177`: `div onClick` → `<button aria-pressed>`; nested buttons moved out.
- `MultiStudentVideoGrid.tsx:243,263`: `aria-label` + `aria-pressed` instead of `title=`.
- Info only in `title=`/hover: `AssessmentReportClient.tsx:160` (visible legend + accessible text), `ParentAssessmentClient.tsx:165` (status visible on mobile).
- `NotificationBell` dropdown full width below `sm`.
- `tests/touch-targets.spec.ts`: at iPad viewport (820×1180, `hasTouch`) on the a11y page list, assert every visible `button, a:not(p a), [role=button], input, select` has bounding box ≥44×44 (inline text links excluded); keep axe `target-size` via `wcag22aa`.

## Out of scope
Young-student sizes (UX-6); redesign of layouts.

## Acceptance criteria
- touch-targets spec green for student, teacher, parent, supervisor pages.
- `grep -rn 'title=' app/dashboard components` shows no element whose only label/info is `title`.
- No `onClick` on non-interactive elements (`jsx-a11y/click-events-have-key-events` and `no-static-element-interactions` at error level for `app/` and `components/`).

## Tests
Negative: spec fails if a 24px button is added (verify by temporarily asserting on a known small control before fixing — red first).
Positive: plan editor move/done/skip are ≥44px; console tile and actions ≥48px; video toggles expose pressed state to axe.
Edge: inline links in paragraphs are exempt; disabled buttons still sized; Gray theme focus rings visible; landscape and portrait iPad.

## Files likely touched
Files listed above, `eslint.config.mjs`, `tests/touch-targets.spec.ts`, `tests/a11y.spec.ts` (add tablet project pages).

## Dependencies
UX-1 (cards already compliant).

## Status (2026-12-01)
- `tests/touch-targets.spec.ts`: iPad viewport (820×1180, touch). It measures every button, link, field and summary on 20 pages across 4 roles. The first run found 213 controls under 44×44.
- **Fix 1, `app/globals.css`:** an `@media (pointer: coarse)` base rule gives buttons, selects, summaries and text fields `min-height: 44px` (buttons also get `min-width`). Mouse users keep the dense layout. That fixed every button and field in one go.
- **Fix 2, links:** links styled as buttons, plus the chrome (wayfinding back pill and crumbs, footer, logo), get `min-h-11` (and `min-w-11` for short words). Inline text links stay exempt (WCAG 2.5.8).
- **Fix 3, the remaining offenders:**
  - the live-session student tile was a clickable `div`; its name is now a stretched `<button aria-pressed>`;
  - the "Assign" and "Message" buttons did nothing, so they're removed;
  - the admin "Active Only" switch was a `div`; it's now a `button role=switch` with a label, so the keyboard reaches it;
  - the video camera and mic toggles are now named with `aria-label`, not just `title`;
  - Daily event handlers are typed, so no `any` is left;
  - the student sessions page rendered a second site footer, now removed.
