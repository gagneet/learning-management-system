# WEB-4 Home for parents and children

**Status:** Done (2.4.0, PR #175).

## Goal
The home page speaks to parents (progress you can see, reports, the tutor knows when your child is stuck, safe) and to
children (friendly, a little playful), and every main button leads to the demo form.

## Scope
- `components/marketing/Pip.tsx`: Pip from the GD-5 children's explainer (`media/explainers/children/compositions/pip.html`), an original paper-kite mascot in inline SVG (decorative, `aria-hidden`); one flutter
  animation, off under `prefers-reduced-motion`.
- `HomeContent.tsx`: new hero, For parents, For children, How a session works (stepper client component, buttons with
  `aria-pressed`, all steps readable without JS), For centres (feature cards kept), FAQ with `<details>`, demo band.
- "Get Started Free" removed; primary button **Book a demo** → `/contact#book`.
- Every statement checked against `docs/user-guides/roles/parent.md` and `student.md`.

## Tests (`tests/api/marketing-pages.test.ts`)
- Negative: no "Get Started Free", no invented numbers, testimonials, emoji.
- Positive: one `h1`; parents, children and centres sections; FAQ uses `<details>`; **Book a demo** links to `/contact#book`.
- Edge: stepper renders every step's text server-side; Pip's animation sits inside a reduced-motion guard.

## Notes from the build
- Real screenshots exist: GD-5 captured the seeded demo (`media/explainers/*/assets/screens/`). Two are used (`public/marketing/`).
- The seat illustration and the proof grid were removed; their facts moved to the FAQ.
