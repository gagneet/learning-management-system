// @featuretrace:refund-reject — AUD-security-3: one path decides a refund linked to an approval request (A-M2); approval
// types the app can't apply are never approved (A-L6); payments can't land on a cancelled invoice and free text is capped (A-L7).
// Layer: test
// Data flow: tests → approvals approve/reject · refunds approve/reject · payments POST → approveRefund / rejectRefund (centre-scoped)
// Related: app/api/finance/_lib/shared.ts, app/api/governance/approvals/[id]/approve/route.ts,
//          app/api/governance/approvals/[id]/reject/route.ts, app/api/finance/payments/route.ts, lib/approvals.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditApprove } from "@/lib/audit";
import { approvalHasEffect } from "@/lib/approvals";
import { POST as approveApproval } from "@/app/api/governance/approvals/[id]/approve/route";
import { POST as rejectApproval } from "@/app/api/governance/approvals/[id]/reject/route";
import { POST as approveRefundRoute } from "@/app/api/finance/refunds/[id]/approve/route";
import { POST as rejectRefundRoute } from "@/app/api/finance/refunds/[id]/reject/route";
import { POST as recordPayment } from "@/app/api/finance/payments/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditApprove: vi.fn(), auditReject: vi.fn(), auditCreate: vi.fn(), auditUpdate: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const p = {
    approvalRequest: { findUnique: vi.fn(), updateMany: vi.fn() },
    refund: { findUnique: vi.fn(), findFirst: vi.fn(), findUniqueOrThrow: vi.fn(), updateMany: vi.fn() },
    studentAccount: { update: vi.fn() },
    invoice: { findUnique: vi.fn(), findUniqueOrThrow: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    payment: { create: vi.fn() },
    user: { updateMany: vi.fn() },
    $transaction: vi.fn(),
  };
  p.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(p));
  return { prisma: p };
});

const m = <T,>(fn: T) => fn as unknown as Mock;
const as = (role: string, id = "fin", centerId = "c1") =>
  m(auth).mockResolvedValue({ user: { id, name: id, email: `${id}@x`, role, centerId } });
const req = (body: unknown) => new NextRequest("http://x/api", { method: "POST", body: JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

const APPROVAL = { id: "ap1", type: "REFUND", status: "PENDING", requestedById: "sup", centreId: "c1", resourceType: "Refund", resourceId: "r1", metadata: null, expiresAt: new Date(Date.now() + 86_400_000) };
const REFUND = { id: "r1", centreId: "c1", status: "PENDING", requestedById: "ca", approvalRequestId: "ap1" };
const amount = { toString: () => "75.00" };

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.approvalRequest.findUnique).mockResolvedValue(APPROVAL);
  m(prisma.approvalRequest.updateMany).mockResolvedValue({ count: 1 });
  m(prisma.refund.findFirst).mockResolvedValue(REFUND);
  m(prisma.refund.findUnique).mockResolvedValue(REFUND);
  m(prisma.refund.updateMany).mockResolvedValue({ count: 1 });
  m(prisma.refund.findUniqueOrThrow).mockResolvedValue({ ...REFUND, amount, payment: { invoice: { id: "i1", studentAccountId: "a1" } } });
  m(prisma.invoice.update).mockResolvedValue({ status: "PAID", balance: { lte: () => false }, paidAmount: { gt: () => true } });
});

const approvalFlips = () => m(prisma.approvalRequest.updateMany).mock.calls.map((c) => c[0]);

describe("A-M2: approving a linked refund through Approvals", () => {
  it("positive: the refund moves money and the approval settles, in one transaction, through approveRefund", async () => {
    as("FINANCE_ADMIN");
    const res = await approveApproval(req({ comments: "Checked the bank statement" }), ctx("ap1"));
    expect(res.status).toBe(200);
    expect(m(prisma.refund.updateMany).mock.calls[0][0]).toMatchObject({ where: { id: "r1", status: "PENDING" }, data: { status: "APPROVED" } });
    expect(prisma.studentAccount.update).toHaveBeenCalled();
    expect(approvalFlips()).toEqual([
      expect.objectContaining({ where: { id: "ap1", status: "PENDING" }, data: expect.objectContaining({ status: "APPROVED", approvedById: "fin", comment: "Checked the bank statement" }) }),
    ]);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(m(auditApprove).mock.calls.map((c) => c[3])).toEqual(["Refund", "ApprovalRequest"]);
  });

  it("negative: the person who asked for the refund can't approve it through someone else's approval request", async () => {
    as("FINANCE_ADMIN", "ca");
    expect((await approveApproval(req({}), ctx("ap1"))).status).toBe(403);
    expect(prisma.refund.updateMany).not.toHaveBeenCalled();
    expect(prisma.approvalRequest.updateMany).not.toHaveBeenCalled();
  });

  it("negative: a refund already decided on Transactions → 409, and the approval is not marked approved", async () => {
    as("FINANCE_ADMIN");
    m(prisma.refund.updateMany).mockResolvedValue({ count: 0 });
    const res = await approveApproval(req({}), ctx("ap1"));
    expect(res.status).toBe(409);
    expect(prisma.approvalRequest.updateMany).not.toHaveBeenCalled();
    expect(auditApprove).not.toHaveBeenCalled();
  });

  it("edge: a REFUND request with no refund linked → 409, nothing written", async () => {
    as("FINANCE_ADMIN");
    m(prisma.refund.findFirst).mockResolvedValue(null);
    expect((await approveApproval(req({}), ctx("ap1"))).status).toBe(409);
    expect(prisma.approvalRequest.updateMany).not.toHaveBeenCalled();
  });

  it("negative: a supervisor (no refund permission) is refused", async () => {
    as("CENTER_SUPERVISOR", "sup2");
    expect((await approveApproval(req({}), ctx("ap1"))).status).toBe(403);
  });
});

describe("A-M2: rejecting a linked refund through Approvals", () => {
  it("positive: refund REJECTED with the reason and the approval settles in the same transaction", async () => {
    as("FINANCE_ADMIN");
    const res = await rejectApproval(req({ comments: "Paid by card; refund the card" }), ctx("ap1"));
    expect(res.status).toBe(200);
    expect(m(prisma.refund.updateMany).mock.calls[0][0]).toMatchObject({
      where: { id: "r1", status: "PENDING" }, data: { status: "REJECTED", rejectionReason: "Paid by card; refund the card" },
    });
    expect(approvalFlips()).toEqual([expect.objectContaining({ where: { id: "ap1", status: "PENDING" }, data: expect.objectContaining({ status: "REJECTED" }) })]);
  });

  it("negative: refund already decided → 409; the requester can't reject their own refund", async () => {
    as("FINANCE_ADMIN");
    m(prisma.refund.updateMany).mockResolvedValue({ count: 0 });
    expect((await rejectApproval(req({ comments: "no" }), ctx("ap1"))).status).toBe(409);
    expect(prisma.approvalRequest.updateMany).not.toHaveBeenCalled();
    as("FINANCE_ADMIN", "ca");
    expect((await rejectApproval(req({ comments: "no" }), ctx("ap1"))).status).toBe(403);
  });
});

describe("A-M2: deciding on Transactions settles the linked approval", () => {
  it("approve: the linked approval request flips PENDING → APPROVED with the refund", async () => {
    as("FINANCE_ADMIN");
    expect((await approveRefundRoute(req({}), ctx("r1"))).status).toBe(200);
    expect(approvalFlips()).toEqual([expect.objectContaining({ where: { id: "ap1", status: "PENDING" }, data: expect.objectContaining({ status: "APPROVED", approvedById: "fin" }) })]);
  });

  it("reject: the linked approval request flips PENDING → REJECTED with the reason", async () => {
    as("FINANCE_ADMIN");
    expect((await rejectRefundRoute(req({ reason: "Duplicate" }), ctx("r1"))).status).toBe(200);
    expect(approvalFlips()).toEqual([expect.objectContaining({ data: expect.objectContaining({ status: "REJECTED", comment: "Duplicate" }) })]);
  });

  it("edge: a refund with no linked approval touches no approval", async () => {
    as("FINANCE_ADMIN");
    m(prisma.refund.findUniqueOrThrow).mockResolvedValue({ ...REFUND, approvalRequestId: null, amount, payment: { invoice: { id: "i1", studentAccountId: "a1" } } });
    expect((await approveRefundRoute(req({}), ctx("r1"))).status).toBe(200);
    expect((await rejectRefundRoute(req({ reason: "no" }), ctx("r1"))).status).toBe(200);
    expect(prisma.approvalRequest.updateMany).not.toHaveBeenCalled();
  });
});

describe("A-L6: approval types the app can't apply", () => {
  it("only refunds, role changes and lesson suggestions have an effect", () => {
    expect(["REFUND", "ROLE_CHANGE", "LESSON_SUGGESTION"].every(approvalHasEffect)).toBe(true);
    expect(["FEE_WAIVER", "TUTOR_OVERRIDE", "PAYROLL_EXCEPTION"].some(approvalHasEffect)).toBe(false);
  });

  it("negative: approving a fee waiver → 409, nothing written; positive: it can still be declined", async () => {
    as("CENTER_ADMIN", "boss");
    m(prisma.approvalRequest.findUnique).mockResolvedValue({ ...APPROVAL, type: "FEE_WAIVER", resourceType: "Invoice" });
    const res = await approveApproval(req({}), ctx("ap1"));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/can't be approved here/);
    expect(prisma.approvalRequest.updateMany).not.toHaveBeenCalled();
    expect((await rejectApproval(req({ comments: "Not something we do" }), ctx("ap1"))).status).toBe(200);
  });
});

describe("A-L7: comments are capped", () => {
  it("negative: a comment over 500 characters or not text → 400", async () => {
    as("FINANCE_ADMIN");
    expect((await approveApproval(req({ comments: "x".repeat(501) }), ctx("ap1"))).status).toBe(400);
    expect((await rejectApproval(req({ comments: "x".repeat(501) }), ctx("ap1"))).status).toBe(400);
    expect((await rejectApproval(req({ comments: { a: 1 } }), ctx("ap1"))).status).toBe(400);
    expect(prisma.refund.updateMany).not.toHaveBeenCalled();
  });
});

describe("A-L7: payments", () => {
  const INVOICE = { id: "i1", centreId: "c1", status: "SENT", studentAccountId: "a1" };
  const pay = (over: Record<string, unknown> = {}) => recordPayment(req({ invoiceId: "i1", amount: "20.00", method: "CASH", paymentDate: "2026-12-01", ...over }));

  beforeEach(() => {
    m(prisma.invoice.findUnique).mockResolvedValue(INVOICE);
    m(prisma.invoice.updateMany).mockResolvedValue({ count: 1 });
    m(prisma.invoice.findUniqueOrThrow).mockResolvedValue({ balance: { lte: () => false } });
    m(prisma.payment.create).mockResolvedValue({ id: "pay1", invoiceId: "i1", amount, method: "CASH" });
  });

  it("positive: the balance write also requires the invoice still to be open (a cancel in between wins)", async () => {
    as("FINANCE_ADMIN");
    expect((await pay({ reference: "BANK-1" })).status).toBe(201);
    expect(m(prisma.invoice.updateMany).mock.calls[0][0].where).toMatchObject({ id: "i1", status: { in: ["SENT", "PARTIAL", "OVERDUE"] } });
  });

  it("negative: invoice cancelled between the check and the write → 400, no payment", async () => {
    as("FINANCE_ADMIN");
    m(prisma.invoice.updateMany).mockResolvedValue({ count: 0 });
    expect((await pay()).status).toBe(400);
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it("negative: reference or notes over 500 characters, or not text → 400", async () => {
    as("FINANCE_ADMIN");
    expect((await pay({ notes: "x".repeat(501) })).status).toBe(400);
    expect((await pay({ reference: 42 })).status).toBe(400);
    expect(prisma.invoice.updateMany).not.toHaveBeenCalled();
  });
});
