# OPS-17 Approvals nobody on the page can decide

**Status (2026-12-10):** Done (2.7.0, PR #195). Labels ux, bug; milestone 5.

## Found
`/dashboard/supervisor/governance/approvals` lists every pending request in the centre. Supervisors and finance
admins see role changes (`roleChangeBlock`, lib/staff.ts) and, for supervisors, refunds they can never decide. The
page already hid the buttons, but the list gave no sign and the panel only said "You can't decide this kind of request."

## Decision
Read-only, not hidden: a supervisor oversees the centre and should see what is waiting, and the guides already say
"you can read them but not decide them". Each such request is marked **Waiting for <role>**.

## Scope
- `lib/approvals.ts`: `approvalWaitingFor(viewer, approval)`, pure: null when the viewer may decide, else who does
  ("a centre admin", "a super admin" for a move to centre admin, "a finance admin or centre admin" for a refund).
  Uses `roleChangeBlock`, so the page and the routes share the role-change rule.
- Approvals page: the label on pending rows and on the selected request; the **Decision** panel explains, no buttons.
- The approve and reject routes are unchanged and keep refusing (`tests/api/staff.test.ts`, refund tests).
- Guides: supervisor, finance admin.

## Tests (`tests/api/approval-waiting-for.test.ts`)
- Negative: supervisor on a role change (centre admin), a move to centre admin (super admin), a refund; finance admin
  on a role change; centre admin on a move to centre admin.
- Positive: finance admin and centre admin on a refund, centre admin on a role change, super admin on anything,
  supervisor on a fee waiver.
- Edge: your own request returns null (the page says you raised it); bad role metadata waits for a centre admin.
