/**
 * Approval API - Approve approval request
 *
 * POST /api/governance/approvals/[id]/approve - Approve a pending approval request
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { validateCentreAccess } from "@/lib/tenancy";
import { auditApprove, auditCreate, auditUpdate } from "@/lib/audit";
import { roleChangeBlock, roleChangeOf } from "@/lib/staff";
import { parseRequestBody } from "@/lib/academic/route-helpers";
import { Role } from "@prisma/client";
import { approveRefund, clientIp, errorToResponse, optionalText } from "@/app/api/finance/_lib/shared";
import { approvalHasEffect } from "@/lib/approvals";
import { applySuggestion, canDecideSuggestion, notifySuggestionDecided, prepareSuggestion, settleSuggestion } from "@/lib/curriculum/lesson-suggestions";

/**
 * POST /api/governance/approvals/[id]/approve
 * Approve an approval request
 *
 * Body:
 * - comments: string (optional)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasPermission(session, Permissions.APPROVAL_APPROVE)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const parsed = await parseRequestBody<{ comments?: unknown }>(request);
    if ("error" in parsed) return parsed.error;
    const comments = optionalText(parsed.body.comments, "the comment");

    const approval = await prisma.approvalRequest.findUnique({ where: { id } });

    if (!approval) {
      return NextResponse.json({ error: "Approval request not found" }, { status: 404 });
    }

    validateCentreAccess(session, approval.centreId);

    // A-L6: a type the app can't apply is never marked APPROVED (it can still be declined).
    if (!approvalHasEffect(approval.type)) {
      return NextResponse.json({ error: "This kind of request can't be approved here: nothing in the app applies it. Decline it instead." }, { status: 409 });
    }

    if (approval.requestedById === session.user.id) {
      return NextResponse.json(
        { error: "You cannot approve your own request" },
        { status: 403 }
      );
    }

    if (approval.type === "REFUND" && !hasPermission(session, Permissions.FINANCE_REFUND_APPROVE)) {
      return NextResponse.json({ error: "Forbidden - Missing refund approval permission" }, { status: 403 });
    }

    // LP-15: a lesson suggestion is decided only by someone who may edit that centre's lessons.
    if (approval.type === "LESSON_SUGGESTION" && !canDecideSuggestion(session, approval.centreId)) {
      return NextResponse.json({ error: "Only a supervisor or centre admin can decide a lesson suggestion" }, { status: 403 });
    }

    // R2-5b: a role change is decided by a centre admin (a move to centre admin by a super admin), never by its requester.
    const roleMove = approval.type === "ROLE_CHANGE" ? roleChangeOf(approval.metadata) : null;
    if (approval.type === "ROLE_CHANGE") {
      const block = roleMove ? roleChangeBlock(session.user, { requestedById: approval.requestedById, to: roleMove.to }) : "This request is incomplete.";
      if (block) return NextResponse.json({ error: block }, { status: 403 });
    }

    if (approval.status === "PENDING" && approval.expiresAt < new Date()) {
      return NextResponse.json({ error: "Approval request has expired" }, { status: 400 });
    }

    // A-M2: a refund request is decided by approveRefund alone (the refund flip is the lock; it settles this request in
    // the same transaction), never by its own requester, even if someone else raised the approval request.
    const refund = approval.type === "REFUND"
      ? await prisma.refund.findFirst({ where: { approvalRequestId: approval.id }, select: { id: true, requestedById: true } })
      : null;
    if (approval.type === "REFUND") {
      if (!refund) return NextResponse.json({ error: "This request has no refund to decide." }, { status: 409 });
      if (refund.requestedById === session.user.id) {
        return NextResponse.json({ error: "You cannot approve your own refund request" }, { status: 403 });
      }
      if (approval.status !== "PENDING") {
        return NextResponse.json({ error: `Approval request is already ${approval.status.toLowerCase()}` }, { status: 400 });
      }
    }

    // LP-5c: a lesson suggestion must still fit its lesson before it is accepted (nothing is written for a stale one).
    const suggestion = approval.type === "LESSON_SUGGESTION" && approval.status === "PENDING" ? await prepareSuggestion(approval) : null;
    if (suggestion && !suggestion.ok) return NextResponse.json({ error: suggestion.error }, { status: 400 });

    // Atomic PENDING -> APPROVED transition (prevents double-processing; expiry checked in the same write). R2-5b: a role
    // change is applied in the same transaction, so an approval is never consumed without its move.
    const flipped = refund
      ? { count: (await approveRefund(refund.id, session.user, clientIp(request), comments)) ? 1 : 0, roleApplied: false }
      : await prisma.$transaction(async (tx) => {
          const res = await tx.approvalRequest.updateMany({
            where: { id, status: "PENDING", expiresAt: { gt: new Date() } },
            data: {
              status: "APPROVED",
              approvedById: session.user.id,
              approvedByName: session.user.name || session.user.email || "Unknown",
              approvedAt: new Date(),
              comment: comments,
            },
          });
          let roleApplied = false;
          if (res.count === 1 && roleMove) {
            // Applied only if they still hold the old role and are active (a later change or deactivation wins).
            const applied = await tx.user.updateMany({
              where: { id: approval.resourceId, centerId: approval.centreId, role: roleMove.from, deactivatedAt: null },
              data: { role: roleMove.to },
            });
            roleApplied = applied.count === 1;
          }
          return { count: res.count, roleApplied };
        });

    if (flipped.count !== 1) {
      if (refund) return NextResponse.json({ error: "This refund has already been decided on the Transactions page." }, { status: 409 });
      return NextResponse.json(
        { error: approval.status === "PENDING" ? "Approval request has expired" : `Approval request is already ${approval.status.toLowerCase()}` },
        { status: 400 }
      );
    }

    if (suggestion?.ok) {
      const who = [session.user.id, session.user.name || session.user.email || "Unknown", session.user.role as Role] as const;
      const applied = await applySuggestion(approval.resourceId, approval.centreId, suggestion.input);
      if (applied?.copiedFrom) {
        await auditCreate(...who, "AgeAssessmentLesson", applied.lessonId, { action: "COPY_TO_CENTRE", copiedFrom: applied.copiedFrom, approvalId: approval.id }, approval.centreId, clientIp(request));
      }
      if (applied?.save.status !== 200) {
        // ponytail: compensating step, not one transaction (the copy and save keep their own); the request goes back to
        // PENDING so the suggestion is never lost. Thread a tx through centre-lessons-db if this ever needs to be atomic.
        await prisma.approvalRequest.updateMany({
          where: { id, status: "APPROVED", approvedById: session.user.id },
          data: { status: "PENDING", approvedById: null, approvedByName: null, approvedAt: null, comment: null },
        });
        const why = applied?.save.status === 400 ? applied.save.errors.join("; ") : "the lesson is no longer in use";
        return NextResponse.json({ error: `The suggestion could not be applied (${why}). It is still waiting.` }, { status: 409 });
      }
      await auditUpdate(...who, "AgeAssessmentLesson", applied.lessonId, applied.save.before, { action: "ACCEPT_SUGGESTION", approvalId: approval.id, ...applied.save.after }, approval.centreId, clientIp(request));
      // NOT-10: only now (applied, so it stays accepted) do the leaders' "suggested" notices settle.
      await settleSuggestion(approval.id);
    }

    if (roleMove && flipped.roleApplied) {
      await auditUpdate(
        session.user.id, session.user.name || session.user.email || "Unknown", session.user.role as Role, "User", approval.resourceId,
        { role: roleMove.from }, { role: roleMove.to }, approval.centreId, clientIp(request),
      );
    }

    await auditApprove(
      session.user.id,
      session.user.name || session.user.email || "Unknown",
      session.user.role as Role,
      "ApprovalRequest",
      approval.id,
      { type: approval.type, status: approval.status },
      { type: approval.type, status: "APPROVED", comment: comments },
      approval.centreId,
      clientIp(request)
    );
    // LP-15: the tutor hears once (only this request flipped it from PENDING).
    if (suggestion?.ok) await notifySuggestionDecided(approval, "accepted", session.user.name || session.user.email || "Your centre", comments);

    const updatedApproval = await prisma.approvalRequest.findUnique({
      where: { id },
      include: {
        requestedBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json({ approval: updatedApproval });
  } catch (error) {
    return errorToResponse(error, "approving request");
  }
}
