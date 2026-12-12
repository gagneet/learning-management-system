// @featuretrace:people — OPS-17: who decides an approval request, so Approvals shows the rest read-only ("Waiting for …").
// Layer: domain
// Data flow: viewer + approval (type, requester, metadata) → approvalWaitingFor → approvals page label (centre-scoped)
// Related: lib/staff.ts (roleChangeBlock), app/dashboard/supervisor/governance/approvals/page.tsx,
//          app/api/governance/approvals/[id]/approve/route.ts, app/api/governance/approvals/[id]/reject/route.ts
// NOT-10: APPROVAL_GONE / approvalDealtWith: what a notification's link shows when its request is gone or decided.
// Tests: tests/api/approval-waiting-for.test.ts, tests/api/notifications-settle.test.ts
//
// Pure, display only: the approve and reject routes make the same checks themselves and keep refusing.
import type { ApprovalStatus, ApprovalType, Role } from "@prisma/client";
import { formatInZone } from "@/lib/academic/timezone";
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

/**
 * A-L6: approving these does something (a refund moves money, a role changes, a lesson is saved). Any other type
 * (FEE_WAIVER, TUTOR_OVERRIDE, PAYROLL_EXCEPTION: only ever seeded) can be declined but never approved, so an
 * approval never says APPROVED when nothing was applied.
 */
const HAS_EFFECT: ReadonlySet<string> = new Set<ApprovalType>(["REFUND", "ROLE_CHANGE", "LESSON_SUGGESTION"]);
export function approvalHasEffect(type: ApprovalType | string): boolean {
  return HAS_EFFECT.has(type);
}

/** NOT-10: shown on Approvals when a notification's request no longer exists. */
export const APPROVAL_GONE = "This approval request no longer exists. It may have been decided or removed.";

const DEALT: Record<Exclude<ApprovalStatus, "PENDING">, string> = { APPROVED: "approved", REJECTED: "declined", EXPIRED: "expired" };

/** NOT-10: the banner on a request already decided (or expired); null while it waits. Time in the centre's zone. */
export function approvalDealtWith(a: { status: ApprovalStatus; approvedByName: string | null; approvedAt: Date | null }, timeZone: string): string | null {
  if (a.status === "PENDING") return null;
  const by = a.approvedByName && a.status !== "EXPIRED" ? ` by ${a.approvedByName}` : "";
  const at = a.approvedAt ? ` at ${formatInZone(a.approvedAt, timeZone, "dateTime")}` : "";
  return `Already dealt with: ${DEALT[a.status]}${by}${at}.`;
}
