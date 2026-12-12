// @featuretrace:refund-reject — approveRefund / rejectRefund: the one path that decides a refund; a linked approval request
// settles in the same transaction (AUD-security-3, A-M2).
// Layer: service
// Data flow: refunds approve/reject routes · approvals approve/reject routes (REFUND) → approveRefund / rejectRefund (refund row
//            by id, caller already checked the centre) → linked ApprovalRequest settled → auditApprove / auditReject (centre-scoped)
// Related: app/api/finance/refunds/[id]/reject/route.ts, app/api/governance/approvals/[id]/approve/route.ts
// Tests: tests/api/refund-reject.test.ts, tests/api/refund-linked-approval.test.ts
/**
 * Shared helpers for finance / governance / ticket routes.
 * (`_lib` is a private folder: not routed by Next.js.)
 */

import { NextResponse } from "next/server";
import { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditApprove, auditReject } from "@/lib/audit";

export class BadRequestError extends Error {}

/** Map thrown errors to HTTP responses without leaking internals. */
export function errorToResponse(error: unknown, context: string) {
  console.error(`Error ${context}:`, error);
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHORIZED") {
    return NextResponse.json({ error: message }, { status: 401 });
  }
  if (message === "FORBIDDEN" || message.startsWith("SECURITY_VIOLATION")) {
    return NextResponse.json({ error: message }, { status: 403 });
  }
  if (
    error instanceof BadRequestError ||
    error instanceof SyntaxError ||
    error instanceof Prisma.PrismaClientValidationError ||
    message.startsWith("[DecimalError]")
  ) {
    return NextResponse.json(
      { error: error instanceof BadRequestError ? message : "Invalid request" },
      { status: 400 }
    );
  }
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

/**
 * Create a record with a human-readable number that is unique globally
 * (e.g. INV-2026-AB12CD-0001). The centre tag avoids cross-centre collisions;
 * concurrent creates within a centre are retried on P2002.
 * `create` must be safe to re-run (e.g. a whole $transaction).
 */
export async function createWithUniqueNumber<T>(
  prefix: string,
  centreId: string,
  count: () => Promise<number>,
  create: (number: string) => Promise<T>
): Promise<T> {
  const tag = centreId.slice(-6).toUpperCase();
  const year = new Date().getFullYear();
  let seq = (await count()) + 1;
  for (let attempt = 0; attempt < 5; attempt++, seq++) {
    try {
      return await create(`${prefix}-${year}-${tag}-${String(seq).padStart(4, "0")}`);
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
      ) {
        throw error;
      }
    }
  }
  throw new Error(`Could not allocate a unique ${prefix} number`);
}

/**
 * A-L7: optional free text from a request body: undefined when absent or blank, trimmed, at most `max` characters.
 * Throws BadRequestError (400 via errorToResponse) for anything else.
 */
export function optionalText(value: unknown, field: string, max = 500): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new BadRequestError(`${field} must be text.`);
  const text = value.trim();
  if (text.length > max) throw new BadRequestError(`Keep ${field} under ${max} characters.`);
  return text || undefined;
}

/** AUD-security-9 (A-L4): every course and class id a fee plan names belongs to the plan's centre. */
export async function feePlanIdsInCentre(
  data: { applicableCourses?: string[] | null; applicableClasses?: string[] | null },
  centreId: string,
): Promise<boolean> {
  const courses = data.applicableCourses ?? [];
  const classes = data.applicableClasses ?? [];
  const [c, k] = await Promise.all([
    courses.length ? prisma.course.count({ where: { id: { in: courses }, centerId: centreId } }) : 0,
    classes.length ? prisma.classCohort.count({ where: { id: { in: classes }, centreId } }) : 0,
  ]);
  return c === courses.length && k === classes.length;
}

interface Actor {
  id: string;
  name?: string | null;
  email?: string | null;
  role: string;
}

/** A-M2: a refund linked to an approval request settles that request with it (only while it is still PENDING). */
async function settleLinkedApproval(
  tx: Prisma.TransactionClient,
  approvalRequestId: string | null,
  status: "APPROVED" | "REJECTED",
  actor: Actor,
  at: Date,
  comment?: string,
) {
  if (!approvalRequestId) return;
  await tx.approvalRequest.updateMany({
    where: { id: approvalRequestId, status: "PENDING" },
    data: { status, approvedById: actor.id, approvedByName: actor.name || actor.email || "Unknown", approvedAt: at, comment },
  });
}

/**
 * Approve a PENDING refund atomically: flips status (once only), credits the
 * student account and reverses the paid amount on the invoice.
 * Returns null if the refund was not PENDING (already handled). A linked approval request settles in the same transaction.
 */
export async function approveRefund(refundId: string, actor: Actor, ipAddress?: string, comment?: string) {
  const result = await prisma.$transaction(async (tx) => {
    const now = new Date();
    const flipped = await tx.refund.updateMany({
      where: { id: refundId, status: "PENDING" },
      data: { status: "APPROVED", approvedById: actor.id, approvedAt: now },
    });
    if (flipped.count !== 1) {
      return null;
    }

    const refund = await tx.refund.findUniqueOrThrow({
      where: { id: refundId },
      include: { payment: { include: { invoice: true } } },
    });
    const invoice = refund.payment.invoice;
    await settleLinkedApproval(tx, refund.approvalRequestId, "APPROVED", actor, now, comment);

    await tx.studentAccount.update({
      where: { id: invoice.studentAccountId },
      data: {
        totalRefunded: { increment: refund.amount },
        balance: { increment: refund.amount },
      },
    });

    const updated = await tx.invoice.update({
      where: { id: invoice.id },
      data: {
        paidAmount: { decrement: refund.amount },
        balance: { increment: refund.amount },
      },
    });
    if (updated.status !== "CANCELLED") {
      await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          status: updated.balance.lte(0)
            ? "PAID"
            : updated.paidAmount.gt(0)
              ? "PARTIAL"
              : "SENT",
        },
      });
    }

    return { refund, approvedAt: now };
  });

  if (result) {
    await auditApprove(
      actor.id,
      actor.name || actor.email || "Unknown",
      actor.role as Role,
      "Refund",
      refundId,
      { status: "PENDING" },
      {
        status: "APPROVED",
        approvedById: actor.id,
        approvedAt: result.approvedAt.toISOString(),
        amount: result.refund.amount.toString(),
      },
      result.refund.centreId,
      ipAddress
    );
  }
  return result;
}

/**
 * OPS-8: turn down a PENDING refund. Nothing moves (money only moves on approval). The decider is stored in
 * approvedById/approvedAt. A linked approval request settles in the same transaction, with the reason. Null = no longer pending.
 */
export async function rejectRefund(refundId: string, actor: Actor, reason: string, centreId: string, ipAddress?: string) {
  const now = new Date();
  const rejected = await prisma.$transaction(async (tx) => {
    const { count } = await tx.refund.updateMany({
      where: { id: refundId, status: "PENDING" },
      data: { status: "REJECTED", approvedById: actor.id, approvedAt: now, rejectionReason: reason },
    });
    if (count !== 1) return false;
    const { approvalRequestId } = await tx.refund.findUniqueOrThrow({ where: { id: refundId }, select: { approvalRequestId: true } });
    await settleLinkedApproval(tx, approvalRequestId, "REJECTED", actor, now, reason);
    return true;
  });
  if (!rejected) return null;
  await auditReject(
    actor.id,
    actor.name || actor.email || "Unknown",
    actor.role as Role,
    "Refund",
    refundId,
    { status: "PENDING" },
    { status: "REJECTED", reason, rejectedAt: now.toISOString() },
    centreId,
    ipAddress
  );
  return { rejectedAt: now };
}

export { clientIp } from "@/lib/request-ip";
