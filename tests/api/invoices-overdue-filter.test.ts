// R2-3: GET /api/finance/invoices?status=OVERDUE uses the derived rule (by the centre's day), never a stored status.
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/finance/invoices/route";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dayRangeInZone } from "@/lib/academic/timezone";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { invoice: { findMany: vi.fn(async () => []) }, user: { findMany: vi.fn() } } }));
vi.mock("@/lib/academic/route-helpers", () => ({ centreTimezone: vi.fn(async () => "Australia/Sydney") }));

const where = () => (prisma.invoice.findMany as Mock).mock.calls[0][0].where;
const get = (qs: string) => GET(new NextRequest(`http://localhost/api/finance/invoices${qs}`));

beforeEach(() => {
  vi.clearAllMocks();
  (auth as Mock).mockResolvedValue({ user: { id: "f1", role: "FINANCE_ADMIN", centerId: "c1" } });
});

it("positive: status=OVERDUE → unpaid, something owing, due before the centre's today; still centre-scoped", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-02T10:00:00Z"), toFake: ["Date"] });
  expect((await get("?status=OVERDUE")).status).toBe(200);
  vi.useRealTimers();
  expect(where()).toEqual({
    centreId: "c1",
    status: { in: ["SENT", "PARTIAL", "OVERDUE"] },
    balance: { gt: 0 },
    dueDate: { lt: dayRangeInZone(new Date("2026-12-02T10:00:00Z"), "Australia/Sydney").start },
  });
});

it("negative: an unknown status is ignored, not passed to the database", async () => {
  await get("?status=LOST");
  expect(where()).toEqual({ centreId: "c1" });
});
