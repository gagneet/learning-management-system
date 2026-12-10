// @featuretrace:refund-reject — OPS-13: a centre admin approves and rejects refunds in their centre (never their own
// request, never another centre's, PENDING only: a second decision gets 409), audited.
// Layer: test
// Data flow: tests → POST /api/finance/refunds/[id]/{approve,reject} → approveRefund / rejectRefund (centre-scoped)
// Related: lib/rbac.ts, app/api/finance/refunds/[id]/approve/route.ts, app/api/finance/refunds/[id]/reject/route.ts
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditApprove, auditReject } from "@/lib/audit";
import { hasPermission, Permissions } from "@/lib/rbac";
import { POST as approve } from "@/app/api/finance/refunds/[id]/approve/route";
import { POST as reject } from "@/app/api/finance/refunds/[id]/reject/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditReject: vi.fn(), auditApprove: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const tx = {
    refund: { updateMany: vi.fn(), findUniqueOrThrow: vi.fn() },
    studentAccount: { update: vi.fn() },
    invoice: { update: vi.fn() },
  };
  return {
    prisma: {
      refund: { findUnique: vi.fn(), updateMany: vi.fn() },
      $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
      __tx: tx,
    },
  };
});

const m = (fn: unknown) => fn as ReturnType<typeof vi.fn>;
type Tx = { refund: { updateMany: unknown; findUniqueOrThrow: unknown }; invoice: { update: unknown } };
const tx = (prisma as unknown as { __tx: Tx }).__tx;
const as = (role: string, id = "ca", centerId = "c1") =>
  m(auth).mockResolvedValue({ user: { id, name: "Cara", email: `${id}@x`, role, centerId } });
const req = (id: string, verb: string, body?: unknown) =>
  new NextRequest(`http://x/api/finance/refunds/${id}/${verb}`, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });
const doApprove = (id = "r1") => approve(req(id, "approve"), { params: Promise.resolve({ id }) });
const doReject = (id = "r1") => reject(req(id, "reject", { reason: "Paid twice by mistake? No." }), { params: Promise.resolve({ id }) });

const REFUND = { id: "r1", centreId: "c1", status: "PENDING", requestedById: "fin" };
const amount = { toString: () => "40.00" };

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.refund.findUnique).mockResolvedValue(REFUND);
  m(prisma.refund.updateMany).mockResolvedValue({ count: 1 });
  m(tx.refund.updateMany).mockResolvedValue({ count: 1 });
  m(tx.refund.findUniqueOrThrow).mockResolvedValue({
    ...REFUND, refundNumber: "REF-1", amount, payment: { invoice: { id: "i1", studentAccountId: "a1" } },
  });
  m(tx.invoice.update).mockResolvedValue({ status: "PAID", balance: { lte: () => false }, paidAmount: { gt: () => true } });
});

describe("OPS-13: centre admins decide refunds", () => {
  it("the role matrix gives a centre admin refund approval; supervisor and tutor still lack it", () => {
    const s = (role: string) => ({ user: { id: "u", role, centerId: "c1" } });
    expect(hasPermission(s("CENTER_ADMIN"), Permissions.FINANCE_REFUND_APPROVE)).toBe(true);
    expect(hasPermission(s("CENTER_SUPERVISOR"), Permissions.FINANCE_REFUND_APPROVE)).toBe(false);
    expect(hasPermission(s("TEACHER"), Permissions.FINANCE_REFUND_APPROVE)).toBe(false);
  });

  it("a centre admin approves another person's refund in their centre: compare-and-set on PENDING, audited", async () => {
    as("CENTER_ADMIN");
    const res = await doApprove();
    expect(res.status).toBe(200);
    expect(m(tx.refund.updateMany).mock.calls[0][0]).toMatchObject({
      where: { id: "r1", status: "PENDING" }, data: { status: "APPROVED", approvedById: "ca" },
    });
    expect(m(auditApprove)).toHaveBeenCalled();
    expect(m(auditApprove).mock.calls[0].slice(0, 5)).toEqual(["ca", "Cara", "CENTER_ADMIN", "Refund", "r1"]);
  });

  it("a centre admin rejects another person's refund in their centre, audited with the centre", async () => {
    as("CENTER_ADMIN");
    expect((await doReject()).status).toBe(200);
    expect(m(auditReject).mock.calls[0][2]).toBe("CENTER_ADMIN");
    expect(m(auditReject).mock.calls[0][7]).toBe("c1");
  });

  it("refuses a centre admin's own request, on approve and on reject", async () => {
    as("CENTER_ADMIN", "fin");
    expect((await doApprove()).status).toBe(403);
    expect((await doReject()).status).toBe(403);
    expect(m(tx.refund.updateMany)).not.toHaveBeenCalled();
    expect(m(prisma.refund.updateMany)).not.toHaveBeenCalled();
  });

  it("refuses another centre's refund, on approve and on reject", async () => {
    as("CENTER_ADMIN", "ca", "c2");
    expect((await doApprove()).status).toBe(403);
    expect((await doReject()).status).toBe(403);
    expect(m(tx.refund.updateMany)).not.toHaveBeenCalled();
    expect(m(prisma.refund.updateMany)).not.toHaveBeenCalled();
  });

  it("still refuses a supervisor and a tutor", async () => {
    for (const role of ["CENTER_SUPERVISOR", "TEACHER"]) {
      as(role);
      expect((await doApprove()).status, role).toBe(403);
      expect((await doReject()).status, role).toBe(403);
    }
  });

  it("two leaders decide the same refund at once: the first wins, the second gets 409 and nothing is audited for it", async () => {
    as("CENTER_ADMIN");
    expect((await doApprove()).status).toBe(200);
    vi.clearAllMocks();
    m(prisma.refund.findUnique).mockResolvedValue(REFUND);
    m(tx.refund.updateMany).mockResolvedValue({ count: 0 });
    m(prisma.refund.updateMany).mockResolvedValue({ count: 0 });
    as("FINANCE_ADMIN", "fa");
    expect((await doApprove()).status).toBe(409);
    expect((await doReject()).status).toBe(409);
    expect(m(auditApprove)).not.toHaveBeenCalled();
    expect(m(auditReject)).not.toHaveBeenCalled();
  });
});
