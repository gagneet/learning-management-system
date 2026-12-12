// @featuretrace:refund-reject — OPS-8: whoever may approve a refund may reject it, with a reason, audited.
// Layer: test
// Data flow: tests → POST /api/finance/refunds/[id]/reject → rejectRefund (centre-scoped)
// Related: app/api/finance/refunds/[id]/reject/route.ts, app/api/finance/_lib/shared.ts
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditReject } from "@/lib/audit";
import { POST } from "@/app/api/finance/refunds/[id]/reject/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditReject: vi.fn(), auditApprove: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const p = { refund: { findUnique: vi.fn(), updateMany: vi.fn(), findUniqueOrThrow: vi.fn(async () => ({ approvalRequestId: null })) }, $transaction: vi.fn() };
  p.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(p));
  return { prisma: p };
});

const m = (fn: unknown) => fn as ReturnType<typeof vi.fn>;
const as = (role: string, id = "fin", centerId = "c1") =>
  m(auth).mockResolvedValue({ user: { id, name: "Fiona", email: `${id}@x`, role, centerId } });
const call = (body: unknown, id = "r1") =>
  POST(new NextRequest(`http://x/api/finance/refunds/${id}/reject`, { method: "POST", body: JSON.stringify(body) }), { params: Promise.resolve({ id }) });
const REFUND = { id: "r1", centreId: "c1", status: "PENDING", requestedById: "admin", amount: { toString: () => "40.00" } };

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.refund.findUnique).mockResolvedValue(REFUND);
  m(prisma.refund.updateMany).mockResolvedValue({ count: 1 });
});

describe("POST /api/finance/refunds/[id]/reject", () => {
  it("a finance admin rejects a pending refund with a reason: REJECTED, reason kept, audited", async () => {
    as("FINANCE_ADMIN");
    const res = await call({ reason: "  Paid by card; refund the card instead  " });
    expect(res.status).toBe(200);
    expect(m(prisma.refund.updateMany).mock.calls[0][0]).toMatchObject({
      where: { id: "r1", status: "PENDING" },
      data: { status: "REJECTED", approvedById: "fin", rejectionReason: "Paid by card; refund the card instead" },
    });
    expect(m(auditReject)).toHaveBeenCalledWith(
      "fin", "Fiona", "FINANCE_ADMIN", "Refund", "r1", { status: "PENDING" },
      expect.objectContaining({ status: "REJECTED", reason: "Paid by card; refund the card instead" }), "c1", undefined,
    );
  });

  it("needs a reason", async () => {
    as("FINANCE_ADMIN");
    expect((await call({ reason: "   " })).status).toBe(400);
    expect((await call({})).status).toBe(400);
    expect(m(prisma.refund.updateMany)).not.toHaveBeenCalled();
  });

  it("refuses anyone who may not approve refunds (supervisor, tutor)", async () => {
    for (const role of ["CENTER_SUPERVISOR", "TEACHER"]) {
      as(role);
      expect((await call({ reason: "no" })).status, role).toBe(403);
    }
    expect(m(prisma.refund.updateMany)).not.toHaveBeenCalled();
  });

  it("refuses the person who asked for the refund, another centre's refund, and one already decided", async () => {
    as("FINANCE_ADMIN", "admin");
    expect((await call({ reason: "no" })).status).toBe(403);
    as("FINANCE_ADMIN", "fin", "c2");
    expect((await call({ reason: "no" })).status).toBe(403);
    as("FINANCE_ADMIN");
    m(prisma.refund.updateMany).mockResolvedValue({ count: 0 });
    expect((await call({ reason: "no" })).status).toBe(409);
    expect(m(auditReject)).not.toHaveBeenCalled();
    m(prisma.refund.findUnique).mockResolvedValue(null);
    expect((await call({ reason: "no" })).status).toBe(404);
  });

  it("never takes the centre from the body", async () => {
    as("FINANCE_ADMIN");
    expect((await call({ reason: "no", centreId: "c1" })).status).toBe(403);
  });
});
