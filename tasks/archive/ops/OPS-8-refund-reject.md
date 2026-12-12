# OPS-8 Refunds: reject one, and send the Home banner to Transactions

**Status (2026-12-10):** Done (2.3.0, PR #155). Labels finance, bug; milestone 5 (Operations: Finance, Tickets & Governance).

## Seen in the code (2026-12-10)
- Confirmed: `POST /api/finance/refunds/[id]/approve` is the only decision route. `RefundStatus` already has REJECTED, but
  only `POST /api/governance/approvals/[id]/reject` sets it, and only for a refund linked to an approval request.
- Confirmed: refunds never create an `ApprovalRequest` (`POST /api/finance/refunds` doesn't), yet the Home banner
  (`SupervisorAnalyticsView`) links to **Approvals**. The banner also showed to supervisors without the money switch, who
  can't open Transactions.
- Confirmed: CENTER_ADMIN has `FINANCE_REFUND_REQUEST` and `FINANCE_REFUND_VIEW` but not `FINANCE_REFUND_APPROVE`
  (`lib/rbac.ts`). Left as it is: see Decision.

## Scope
- `POST /api/finance/refunds/[id]/reject { reason }`: same gate as approve (`FINANCE_REFUND_APPROVE`, refund in the
  caller's centre, not the caller's own request); PENDING → REJECTED by compare-and-set; decider in
  `approvedById`/`approvedAt` (as the approvals route does); reason in the new nullable `Refund.rejectionReason`;
  `auditReject`.
- Transactions: **Reject** next to **Approve** opens a reason field (**Reject refund**); a rejected row shows the reason.
- Home banner: links to `/dashboard/supervisor/transactions?status=PENDING`; `pendingRefunds` is 0 unless
  `canViewCentreMoney` (so the CSV export line follows too).
- Guides: finance admin, centre admin, super admin. API reference.

## Decision for the owner
Should centre admins approve (and reject) refunds? Today a centre with no finance admin can only get a refund decided by
the super admin. Giving CENTER_ADMIN `FINANCE_REFUND_APPROVE` is one line in `lib/rbac.ts`; the "not your own request"
rule keeps two people involved. Not changed here: separation of duties is a business call.

## Tests
- `tests/api/refund-reject.test.ts`: positive (finance admin rejects: REJECTED, reason trimmed, audited); negative (no
  reason, centre admin / supervisor / tutor, own request, other centre, `centreId` in body, already decided, unknown id).
- `tests/api/supervisor-analytics-view.test.ts`: the banner links to Transactions with `status=PENDING`, never Approvals;
  no banner at 0.
