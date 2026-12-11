# AUD-wcag-3: Phone and zoom nav drawer as a modal dialog (wcag M2, Low 4, Low 5)

Status: Done (2.9.0, PR #229) (chained on AUD-wcag-1, PR #223)

## Goal
Below 1024 px (phones, and a desktop at 200 % zoom) keyboard and switch users reach the navigation in a natural order,
and never tab through controls hidden behind the drawer's backdrop.

## Findings (checked against the code on 2026-12-11)
- **M2, confirmed.** `components/shell/SideNav.tsx` rendered the drawer as a `fixed inset-0` div with a full-screen
  button as backdrop: nothing moved focus in, no Escape, nothing made the page behind inert, no focus return, and
  "Open menu" (`TopBar.tsx`) had no `aria-expanded`. Affects staff and teen students (the two shells with `SideNav`).
- **Low 4, confirmed.** `BulkPlaceModal` (`app/dashboard/tutor/assessment/AssessmentGridClient.tsx`) was a
  `role="dialog" aria-modal` div with no focus handling or Escape.
- **Low 5, confirmed.** `AccountMenu` closed on Escape but left focus inside the removed menu (it fell to `<body>`).
  Also found: inside the new modal drawer, Escape in the account menu would have closed the drawer as well.

## Scope
- `SideNav`: the drawer is a native `<dialog aria-label="Menu">`, opened with `showModal()` when `navOpen` turns on
  and closed when it turns off (navigation still closes it through `ShellUI`). Its `close` event (Escape, Close
  button, backdrop click) clears `navOpen`. The browser moves focus in, makes the page inert and returns focus to
  "Open menu". Same width, surface (white, gray-800, teen `#1A1F27`) and backdrop as before. Contents render only
  while open, so there is no second copy of the nav in the DOM.
- `TopBar`: "Open menu" gets `aria-haspopup="dialog"` and `aria-expanded`.
- `AccountMenu`: Escape closes the menu, cancels the key's default (so an enclosing dialog stays open) and puts focus
  back on the account button when it was inside the menu.
- `BulkPlaceModal`: a native `<dialog>` with `showModal()`; Close and Cancel call `dialog.close()` (focus returns to
  the button), Escape is ignored while submitting. After a placement the dialog stays open with the result (and any
  errors, which used to vanish with it) and a **Done** button; the selection is kept, so focus has a button to return
  to. Before, success unmounted the dialog, clearing the selection and dropping focus to `<body>` (found in review).
- Edge test changed from the report: after following a drawer link, focus returns to "Open menu" (the native
  dialog's focus return), not to the new page's skip link. Next.js does not move focus on client navigation, and the
  button is the control the user last used.

## Tests
- Vitest `tests/api/nav-drawer.test.ts` (`next/navigation`, `ShellUI` and the bell mocked):
  - Neg: closed, the drawer is an empty `<dialog aria-label="Menu">` and there is no `fixed inset-0` overlay;
    "Open menu" has `aria-expanded="false"` and `aria-haspopup="dialog"`, `true` when open.
  - Pos: open, the dialog holds the Main nav, the account menu and one Close button; `showModal()` opens it and its
    close event clears `navOpen`.
  - Edge: the teen drawer keeps `#1A1F27` and the light focus ring; Escape in the account menu calls
    `preventDefault()` and refocuses the button; bulk placement is a `<dialog>` opened with `showModal()`.
- Playwright `tests/a11y-nav-drawer.spec.ts` (390 px, teacher@; needs the seeded demo database):
  - Neg: Enter on "Open menu" → focus inside the drawer; 20 Tabs never reach the page behind.
  - Pos: Escape closes it; focus is back on "Open menu"; `aria-expanded="false"`.
  - Edge: a drawer link navigates and the drawer is closed on the new page; Escape in the account menu inside the
    drawer closes only the menu and refocuses its button.
