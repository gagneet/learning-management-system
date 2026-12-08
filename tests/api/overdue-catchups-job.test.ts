// @featuretrace:catchup-sla — Nightly job: a catch-up turns OVERDUE once its due day has passed in its centre's timezone, not during it.
// Layer: test
// Data flow: tests → scripts/updateOverdueCatchups.ts (global: every centre, each in its own timezone)
// Related: scripts/updateOverdueCatchups.ts
//          lib/catchup-sla.ts
import type { Mock } from "vitest";
import { prisma } from "@/lib/prisma";
import { updateOverdueCatchups } from "@/scripts/updateOverdueCatchups";

vi.mock("@/lib/prisma", () => ({
  prisma: { center: { findMany: vi.fn() }, catchUpPackage: { updateMany: vi.fn() } },
}));
const db = prisma as unknown as { center: { findMany: Mock }; catchUpPackage: { updateMany: Mock } };

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  db.catchUpPackage.updateMany.mockResolvedValue({ count: 2 });
});

describe("updateOverdueCatchups", () => {
  it("marks open packages due before the start of today in each centre's own timezone", async () => {
    db.center.findMany.mockResolvedValue([
      { id: "syd", timezone: "Australia/Sydney" },
      { id: "per", timezone: "Australia/Perth" },
    ]);
    // 3 am Thu 3 Dec Sydney (UTC+11) = midnight Perth (UTC+8)
    const r = await updateOverdueCatchups(new Date("2026-12-02T16:00:00Z"));
    expect(db.catchUpPackage.updateMany).toHaveBeenCalledWith({
      where: { centreId: "syd", dueDate: { lt: new Date("2026-12-02T13:00:00Z") }, status: { in: ["PENDING", "IN_PROGRESS"] } },
      data: { status: "OVERDUE" },
    });
    expect(db.catchUpPackage.updateMany).toHaveBeenCalledWith({
      where: { centreId: "per", dueDate: { lt: new Date("2026-12-02T16:00:00Z") }, status: { in: ["PENDING", "IN_PROGRESS"] } },
      data: { status: "OVERDUE" },
    });
    expect(r).toEqual({ updated: 4 });
  });

  it("negative: a package due earlier today is left alone (the cut-off is today's midnight, not now)", async () => {
    db.center.findMany.mockResolvedValue([{ id: "syd", timezone: "Australia/Sydney" }]);
    const now = new Date("2026-12-02T05:00:00Z"); // 4 pm Wed 2 Dec Sydney
    await updateOverdueCatchups(now);
    const cutOff = (db.catchUpPackage.updateMany.mock.calls[0][0] as { where: { dueDate: { lt: Date } } }).where.dueDate.lt;
    expect(cutOff).toEqual(new Date("2026-12-01T13:00:00Z"));
    expect(cutOff.getTime()).toBeLessThan(now.getTime());
  });

  it("edge: an unknown timezone falls back to the default centre zone", async () => {
    db.center.findMany.mockResolvedValue([{ id: "x", timezone: "Not/AZone" }]);
    await updateOverdueCatchups(new Date("2026-12-02T05:00:00Z"));
    expect(db.catchUpPackage.updateMany.mock.calls[0][0].where.dueDate.lt).toEqual(new Date("2026-12-01T13:00:00Z"));
  });
});
