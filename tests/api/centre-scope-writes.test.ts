// @featuretrace:super-admin-scope — OPS-12: a settings write from a picked centre goes to that centre and is audited there.
// Layer: test
// Data flow: tests → PUT /api/academic/centre-settings/supervisor-money?centreId= → writeCentreId → Center.settings (centre-scoped)
// Related: lib/centre-scope.ts, app/api/academic/centre-settings/supervisor-money/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth as authFn } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { PUT } from "@/app/api/academic/centre-settings/supervisor-money/route";

vi.mock("@/lib/prisma", () => ({ prisma: { center: { findUnique: vi.fn(), update: vi.fn() } } }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));
const findCentre = prisma.center.findUnique as unknown as Mock;
const update = prisma.center.update as unknown as Mock;
const auth = authFn as unknown as Mock;
const as = (role: string) => auth.mockResolvedValue({ user: { id: "u", name: "U", role, centerId: "home" } });
const put = (qs: string, body: unknown = { supervisorCanSeeMoney: true }) =>
  PUT(new NextRequest(`http://x/api/academic/centre-settings/supervisor-money${qs}`, { method: "PUT", body: JSON.stringify(body) }));

beforeEach(() => {
  vi.clearAllMocks();
  findCentre.mockImplementation(({ where }: { where: { id: string } }) =>
    Promise.resolve(where.id === "nope" ? null : { id: where.id, settings: {} }));
});

describe("settings writes from a picked centre (OPS-12)", () => {
  it("positive: a super admin's write goes to the picked centre and is audited with that centreId", async () => {
    as("SUPER_ADMIN");
    expect((await put("?centreId=other")).status).toBe(200);
    expect(update.mock.calls[0][0].where).toEqual({ id: "other" });
    const audit = (auditUpdate as unknown as Mock).mock.calls[0];
    expect(audit[4]).toBe("other");
    expect(audit[7]).toBe("other");
  });

  it("negative: a centre admin's ?centreId= is ignored: the write goes to their own centre", async () => {
    as("CENTER_ADMIN");
    expect((await put("?centreId=other")).status).toBe(200);
    expect(update.mock.calls[0][0].where).toEqual({ id: "home" });
    expect((auditUpdate as unknown as Mock).mock.calls[0][7]).toBe("home");
  });

  it("negative: an unknown centre is 404 and nothing is written", async () => {
    as("SUPER_ADMIN");
    expect((await put("?centreId=nope")).status).toBe(404);
    expect(update).not.toHaveBeenCalled();
    expect(auditUpdate).not.toHaveBeenCalled();
  });

  it("never takes the centre from the body", async () => {
    as("SUPER_ADMIN");
    expect((await put("", { supervisorCanSeeMoney: true, centreId: "other" })).status).toBe(403);
    expect(update).not.toHaveBeenCalled();
  });
});
