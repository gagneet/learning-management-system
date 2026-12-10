// @featuretrace:super-admin-scope — OPS-12: which centre a page shows, and which centre a settings write goes to.
// Layer: test
// Data flow: tests → centreScope / pickedCentre / centreOptions / writeCentreId (centre-scoped; SUPER_ADMIN global)
// Related: lib/centre-scope.ts, lib/tenancy.ts
import type { Session } from "next-auth";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { centreOptions, centreScope, pickedCentre, writeCentreId } from "@/lib/centre-scope";

vi.mock("@/lib/prisma", () => ({ prisma: { center: { findMany: vi.fn(), findUnique: vi.fn() } } }));
const m = (fn: unknown) => fn as ReturnType<typeof vi.fn>;
const as = (role: string, centerId = "home") => ({ user: { id: "u", role, centerId } }) as unknown as Session;
const CENTRES = [
  { id: "a", name: "Alpha", timezone: "Australia/Perth" },
  { id: "home", name: "Home", timezone: "Australia/Sydney" },
  { id: "z", name: "Zeta", timezone: "Australia/Sydney" },
];
const put = (qs = "") => new NextRequest(`http://x/api/academic/centre-settings${qs}`, { method: "PUT" });

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.center.findMany).mockResolvedValue(CENTRES);
});

describe("centreScope: the centre a list shows (undefined = every centre)", () => {
  it("negative: anyone but a super admin gets their own centre, whatever ?centreId= says", () => {
    for (const role of ["CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN", "TEACHER", "PARENT"]) {
      expect(centreScope(as(role), "z", CENTRES), role).toBe("home");
      expect(centreScope(as(role), undefined, CENTRES), role).toBe("home");
    }
  });
  it("positive: a super admin sees every centre, and a known ?centreId= narrows it", () => {
    expect(centreScope(as("SUPER_ADMIN"), undefined, CENTRES)).toBeUndefined();
    expect(centreScope(as("SUPER_ADMIN"), "z", CENTRES)).toBe("z");
  });
  it("negative: an unknown centreId is ignored (every centre), never passed to a query", () => {
    expect(centreScope(as("SUPER_ADMIN"), "nope", CENTRES)).toBeUndefined();
  });
  it("edge: a super admin with no home centre still sees every centre", () => {
    expect(centreScope(as("SUPER_ADMIN", ""), undefined, CENTRES)).toBeUndefined();
    expect(centreScope(as("SUPER_ADMIN", ""), "a", CENTRES)).toBe("a");
  });
  it("throws for a session with no centre that isn't a super admin", () => {
    expect(() => centreScope(as("CENTER_ADMIN", ""), "a", CENTRES)).toThrow("UNAUTHORIZED");
  });
});

describe("pickedCentre: one centre for a picker page", () => {
  it("super admin: the picked centre, else home, else the first centre (no home centre)", () => {
    expect(pickedCentre(as("SUPER_ADMIN"), "z", CENTRES)).toBe("z");
    expect(pickedCentre(as("SUPER_ADMIN"), "nope", CENTRES)).toBe("home");
    expect(pickedCentre(as("SUPER_ADMIN", ""), undefined, CENTRES)).toBe("a");
  });
  it("everyone else: their own centre", () => {
    expect(pickedCentre(as("CENTER_ADMIN"), "z", CENTRES)).toBe("home");
  });
});

describe("centreOptions", () => {
  it("super admin: every centre, home centre first", async () => {
    expect((await centreOptions(as("SUPER_ADMIN"))).map((c) => c.id)).toEqual(["home", "a", "z"]);
  });
  it("anyone else: none, and no query", async () => {
    expect(await centreOptions(as("CENTER_ADMIN"))).toEqual([]);
    expect(m(prisma.center.findMany)).not.toHaveBeenCalled();
  });
});

describe("writeCentreId: the centre a settings write goes to", () => {
  it("negative: a centre admin's ?centreId= is ignored: their own centre", async () => {
    expect(await writeCentreId(as("CENTER_ADMIN"), put("?centreId=z"))).toBe("home");
    expect(m(prisma.center.findUnique)).not.toHaveBeenCalled();
  });
  it("positive: a super admin writes to the picked centre once it exists", async () => {
    m(prisma.center.findUnique).mockResolvedValue({ id: "z" });
    expect(await writeCentreId(as("SUPER_ADMIN"), put("?centreId=z"))).toBe("z");
    expect(await writeCentreId(as("SUPER_ADMIN"), put())).toBe("home");
  });
  it("negative: an unknown centre gives null (the route answers 404)", async () => {
    m(prisma.center.findUnique).mockResolvedValue(null);
    expect(await writeCentreId(as("SUPER_ADMIN"), put("?centreId=nope"))).toBeNull();
  });
});
