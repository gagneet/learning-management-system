// @featuretrace:people — OPS-17: who decides an approval request, so Approvals shows the rest read-only ("Waiting for …").
// Layer: domain
// Data flow: viewer + approval (type, requester, metadata) → approvalWaitingFor → approvals page label (centre-scoped)
// Related: lib/staff.ts (roleChangeBlock), app/dashboard/supervisor/governance/approvals/page.tsx,
//          app/api/governance/approvals/[id]/approve/route.ts, app/api/governance/approvals/[id]/reject/route.ts
// Tests: tests/api/approval-waiting-for.test.ts
//
// Pure, display only: the approve and reject routes make the same checks themselves and keep refusing.
import type { ApprovalType, Role } from "@prisma/client";
import { roleChangeBlock, roleChangeOf } from "@/lib/staff";

export interface ApprovalViewer {
  id: string;
  role: Role | string;
  /** Holds `FINANCE_REFUND_APPROVE`. */
  canApproveRefunds: boolean;
  /** LP-15: passes canDecideSuggestion (lib/curriculum/lesson-suggestions.ts) for the viewer's centre. */
  canDecideSuggestions?: boolean;
}

/**
 * Who decides this request when the viewer can't ("a centre admin", "a super admin", "a finance admin or centre admin"),
 * or null when the viewer may. Your own request returns null: the page says you raised it.
 */
export function approvalWaitingFor(
  viewer: ApprovalViewer,
  approval: { type: ApprovalType | string; requestedById: string; metadata: unknown },
): string | null {
  if (approval.requestedById === viewer.id) return null;
  if (approval.type === "REFUND") return viewer.canApproveRefunds ? null : "a finance admin or centre admin";
  if (approval.type === "LESSON_SUGGESTION") return viewer.canDecideSuggestions ? null : "a supervisor or centre admin";
  if (approval.type !== "ROLE_CHANGE") return null;
  const to = roleChangeOf(approval.metadata)?.to ?? "";
  if (roleChangeBlock(viewer, { requestedById: approval.requestedById, to }) === null) return null;
  return to === "CENTER_ADMIN" ? "a super admin" : "a centre admin";
}
