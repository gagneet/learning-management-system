# NOT-4 Confirm in place, not in a browser dialog

**Status (2026-12-10):** Done (2.7.0, PR #198).

## Goal
One-way actions ask "Are you sure?" the same way everywhere, in the page's own style.

## Scope
- `components/ui/ConfirmButton.tsx`: first press shows the question and two buttons ("Yes, remove" / "Keep") in place;
  focus moves to "Keep"; Escape cancels.
- Replace `window.confirm` in `admin/classes/[id]/edit/StudentManagement.tsx`, `components/help/HelpRequestActions.tsx`,
  `components/finance/FinanceForms.tsx`.
- Wording: the question names the thing ("Remove Sam from Year 5 Maths?") and the consequence if it can't be undone.

## Tests
- Negative: no `confirm(` left in `app/` or `components/` (static scan); first press does not call the action.
- Positive: second press ("Yes, …") calls it once.
- Edge: "Keep" restores the button and focus.
