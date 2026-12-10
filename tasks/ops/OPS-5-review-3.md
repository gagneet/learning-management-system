# OPS-5 Review 3: what reviews 1 and 2 did not cover

**Status (2026-12-10):** Todo. Same method as `tasks/archive/review2/README.md`: walk the live demo, log one slice per
finding, change nothing during the review.

## Cover
- **Finance Admin** and **Centre Admin** (no demo button on the login page; sign in with the seeded passwords).
- **Phone (390 px) and tablet (820 px)** for parent and student screens, which are the screens families use on phones.
- **Dark and gray themes** on every page reached in reviews 1 and 2.
- **Email delivery** of a session report and an invitation (after OPS-4).
- **The in-built video call** from tutor and student sides.
- The new role guides (GD-1): follow each guide step by step and log every step that does not match the screen.

## Output
`tasks/review3/README.md` with confirmed-working and slice tables, like review 2.

## Found while writing the role guides (2026-12-10; confirm in the code before slicing)
- Tutors have no menu link to the **Skill Map**: it is reached only from Resources, which is not in the tutor menu either.
- Moderation: when the first marker was another assessor, their draft still claims the item, so the second assessor sees
  "Being marked by" and cannot moderate it.
- Tutors cannot flag an item for moderation from their marking screen, although the demo data has tutor-flagged items.
- Student screens say "promotion test" where `TERMS` says Level Test (`lib/student-pages.ts`).
- No "Forgot password" on the sign-in page; a person asks the centre for a new invitation link.
- Parent guide: "Year level pending" and the "Session is full: capacity N" message are not described in any guide yet.
- Refunds: a finance admin can approve a refund (Transactions) but nobody can reject one; centre admins lack
  `FINANCE_REFUND_APPROVE`.
- The Home banner for pending refunds links to Approvals, but refunds never create an approval request (only role changes do).
- Supervisors and finance admins see approval requests they can never decide (`roleChangeBlock`).
- Centre admins have no menu link to `/admin/courses`, though the page lets them publish.
- A supervisor with the money switch on has no menu entry for Fees or Transactions (only the Home figures link there).
- Super admin: Fees & Invoices, Transactions, Support Tickets, Audit Log and centre Settings show only the home centre;
  Today in the centre is closed to them; people in other centres are read-only. Decide which of these should be all-centre.
