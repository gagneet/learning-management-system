# AUD-security-3: one path decides a linked refund

Status: In review: PR #249
Findings: A-M2, A-L6, A-L7 ([security part A](reports/security-part-A.md)). Milestone 3, labels security, finance.

## Verified against master (2.11.0)
- **A-M2, confirmed.** The approvals approve route flipped the request, then called `approveRefund` outside the transaction
  and ignored its result (refund already decided → request APPROVED, refund REJECTED). The refund routes never touched
  `approvalRequestId`. The self-approval check compared the request's requester, not the refund's. Only the seed links a
  refund to a request today (`prisma/seed.ts`, "REFUND (pending)").
- **A-L6, confirmed.** FEE_WAIVER, TUTOR_OVERRIDE, PAYROLL_EXCEPTION could be approved and nothing happened.
- **A-L7, confirmed.** The payment `updateMany` checked only the balance; `reference`, `notes`, refund `reason` and approval
  `comments` had no type or length check.

## Fix
- `approveRefund` / `rejectRefund` (`app/api/finance/_lib/shared.ts`) are the only code that decides a refund. Each settles the
  linked request (`updateMany where status PENDING`) in the same transaction. `rejectRefund` now runs in a transaction.
- Approvals approve/reject on a REFUND request: find the linked refund (409 when none), 403 when the caller asked for the
  refund, then call `approveRefund` / `rejectRefund`; 409 when the refund is no longer PENDING (request untouched).
- `approvalHasEffect(type)` (`lib/approvals.ts`): approve refuses the other types (409); the Approvals page shows no
  **Approve** button for them and says why. Reject still declines them.
- `optionalText()` (shared.ts): text, trimmed, ≤ 500, else 400. Payments `updateMany` also requires SENT/PARTIAL/OVERDUE.
- Owner: finance admin keeps its current access (no permission changes).

## Tests (`tests/api/refund-linked-approval.test.ts`)
- Positive: approve via Approvals moves money and settles the request in one transaction, audited as Refund and
  ApprovalRequest; reject via Approvals sets the reason; Transactions approve/reject settle the linked request.
- Negative: refund requester refused via someone else's request; refund already decided → 409, request not approved;
  supervisor refused; fee waiver approve → 409; comment > 500 or not text → 400; payment on a cancelled invoice → 400, no
  payment row; notes > 500 or numeric reference → 400.
- Edge: REFUND request with no refund → 409; refund with no request touches no request; fee waiver can still be declined.
