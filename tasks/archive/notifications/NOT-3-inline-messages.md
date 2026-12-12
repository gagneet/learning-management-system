# NOT-3 Inline messages and Banner from one token

**Status (2026-12-10):** Done (2.5.0, PR #158).

## Goal
One way to say "that didn't work" or "done" next to a button, and one set of notice colours.

## Scope
- `lib/design/tokens.ts`: `NOTICE_TONES` (danger, warning, info, success → tint, border, ink), tints taken from
  `NEED_STATES`; Tailwind `notice-*` utilities.
- `components/ui/Banner.tsx` reads the tones from the token (no hex in the component).
- `FormMessage` (in `components/ui/Banner.tsx`): `tone="error"` → `role="alert"`, `text-notice-danger-ink`;
  `tone="done"` → `role="status"`, success ink; renders nothing when empty. `SaveStatus` uses it.
- Replace the hand-written inline errors and done lines (34 `role="alert"` files, the 3 un-announced "Saved" lines and the
  2 un-announced errors) and hand-rolled tinted boxes with `FormMessage` or `Banner`.
- The student lesson page toast (`LessonDetailClient`) becomes a Banner that stays until the next action.

## Notes from the code
- `FormMessage` renders nothing when empty, so `<FormMessage>{error}</FormMessage>` replaces `{error && <p role="alert" …>}`.
  It has `as` ("p" / "span") and `size` ("sm" / "xs" / "inherit") for the inline and toolbar places.
- `PeopleForms`' `Problem` and `FinanceForms`' `ErrorText` wrappers are deleted in favour of it.
- Two lines chose their role at run time (`role={ok ? "status" : "alert"}`: `StepEditor`, `ReportReview`); both use
  `FormMessage tone=…` now. `HelpRequestActions` keeps its always-mounted done line (so it is announced) in the token colour.
- Allowed to set `role="alert"` themselves: Banner/FormMessage, the sign-in form's boxed error, and the video call's
  full-screen connection overlay (now announced).

## Tests (tests/api/ui-primitives.test.ts + tests/api/notice-tones.test.ts)
- Negative: no component under `app/` or `components/` has `role="alert"` on a hand-written red line (static scan,
  allow-list: Banner, FormMessage, SaveStatus, LoginForm's announced error); no `setTimeout(() => setToast(null)`.
- Positive: FormMessage error → `role="alert"` + danger ink; done → `role="status"`; Banner tones use `NOTICE_TONES`.
- Edge: empty message renders nothing; every tone's ink on its tint is ≥ 4.5:1.
