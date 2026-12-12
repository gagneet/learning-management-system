# OPS-13 Centre admins approve and reject refunds

**Status (2026-12-10):** Done (2.6.0, PR #188). Decided in `tasks/archive/DECISIONS-2026-12-10.md` (1). Labels finance, enhancement; milestone 5.

## Scope
- `lib/rbac.ts`: add `FINANCE_REFUND_APPROVE` to `CENTER_ADMIN`. The approve and reject routes keep their rules: same
  centre, never your own request, PENDING only (compare-and-set), audited.
- Transactions shows **Approve** and **Reject** to a centre admin. Guides: centre admin, finance admin, super admin.

## Tests
- Positive: a centre admin approves and rejects another person's refund in their centre (audited).
- Negative: a centre admin's own request, another centre's refund, supervisor and tutor still refused.
- Edge: two leaders decide the same refund at once: one wins, the other gets 409 (the routes answered 400 for a
  non-PENDING refund before this slice; both now answer 409).
- Tests: `tests/api/refund-centre-admin.test.ts`, `tests/api/refund-reject.test.ts`.
