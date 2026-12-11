// @featuretrace:awards-catalogue — AUD-ui-3: the prize catalogue (who may manage it, validation, centre, archive, screen).
// Layer: test
// Data flow: mocked session + Prisma → routes and pages → assertions on writes, audits and markup (centre-scoped)
// Related: lib/rewards/catalogue.ts, app/api/v1/awards/route.ts, app/api/v1/awards/[id]/route.ts,
//          app/dashboard/supervisor/rewards/catalogue/page.tsx
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate, auditDelete, auditUpdate } from "@/lib/audit";
import { gamificationFor } from "@/lib/gamification-settings";
import { hasPermission, Permissions } from "@/lib/rbac";
import { parseAward, catalogueWhere, NAME_MAX } from "@/lib/rewards/catalogue";
import { GET as list, POST as create } from "@/app/api/v1/awards/route";
import { GET as getOne, PATCH, DELETE } from "@/app/api/v1/awards/[id]/route";
import CataloguePage from "@/app/dashboard/supervisor/rewards/catalogue/page";
import RewardsPage from "@/app/dashboard/supervisor/rewards/page";
import TutorRewardsPage from "@/app/dashboard/tutor/rewards/page";
import StudentPrizes from "@/app/dashboard/student/awards/page";
import { getActionCardsForRole } from "@/components/dashboard/config/dashboardActions";
import { crumbsFor } from "@/lib/navigation";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/dashboard/supervisor/rewards/catalogue",
  redirect: vi.fn((to: string) => { throw new Error(`redirect ${to}`); }),
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn(), auditDelete: vi.fn() }));
vi.mock("@/lib/gamification-settings", () => ({ gamificationFor: vi.fn(async () => ({ enabled: true, prizeShop: true })) }));
vi.mock("@/lib/academic/route-helpers", async (orig) => ({ ...(await orig<object>()), centreTimezone: vi.fn(async () => "Australia/Sydney") }));
vi.mock("@/lib/tutor-student-access", () => ({
  studentReadWhere: vi.fn(async (u: { centerId: string }) => ({ role: "STUDENT", centerId: u.centerId })),
}));
vi.mock("@/lib/prisma", () => {
  const db = {
    award: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(), count: vi.fn() },
    awardRedemption: { findMany: vi.fn(), count: vi.fn() },
    gamificationProfile: { findUnique: vi.fn() },
    user: { findMany: vi.fn() },
  };
  return { prisma: db };
});

const m = <T>(fn: T) => fn as unknown as Mock;
const admin = { user: { id: "a1", name: "Ada Admin", role: "CENTER_ADMIN", centerId: "c1" } };
const as = (role: string, over: Record<string, unknown> = {}) => ({ user: { ...admin.user, role, ...over } });
const IP = "203.0.113.9";
const req = (method: string, body?: unknown, url = "http://localhost/api/v1/awards") =>
  new NextRequest(url, { method, headers: { "x-real-ip": IP }, ...(body !== undefined && { body: JSON.stringify(body) }) });
const ctx = { params: Promise.resolve({ id: "w1" }) };
const prize = (over: Record<string, unknown> = {}) => ({
  id: "w1", centreId: "c1", name: "Sticker pack", description: null, awardType: "STICKER", xpCost: 40,
  stockQuantity: null, imageUrl: null, isActive: true, createdAt: new Date("2026-12-01T00:00:00Z"), updatedAt: new Date("2026-12-10T23:30:00Z"),
  ...over,
});
const good = { name: "Sticker pack", xpCost: 40, awardType: "STICKER" };

beforeEach(() => {
  vi.resetAllMocks();
  m(auth).mockResolvedValue(admin);
  m(gamificationFor).mockResolvedValue({ enabled: true, prizeShop: true });
  m(prisma.award.findFirst).mockResolvedValue(prize());
  m(prisma.award.create).mockImplementation(async ({ data }: { data: object }) => prize(data));
  m(prisma.award.update).mockImplementation(async ({ data }: { data: object }) => prize(data));
  m(prisma.award.findMany).mockResolvedValue([]);
  m(prisma.award.count).mockResolvedValue(0);
  m(prisma.awardRedemption.count).mockResolvedValue(0);
});

describe("who may manage the catalogue (rbac REWARD_CATALOGUE_MANAGE)", () => {
  it("centre admins, supervisors and super admins; not tutors, assessors, finance admins, parents or students", () => {
    for (const role of ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"]) {
      expect(hasPermission(as(role), Permissions.REWARD_CATALOGUE_MANAGE)).toBe(true);
    }
    for (const role of ["TEACHER", "ASSESSOR", "FINANCE_ADMIN", "PARENT", "STUDENT"]) {
      expect(hasPermission(as(role), Permissions.REWARD_CATALOGUE_MANAGE)).toBe(false);
    }
  });
});

describe("parseAward", () => {
  it("neg: name, cost, type and stock are checked", () => {
    expect(parseAward({ ...good, name: "  " }, false).ok).toBe(false);
    expect(parseAward({ ...good, name: "x".repeat(NAME_MAX + 1) }, false).ok).toBe(false);
    for (const xpCost of [0, -5, 1.5, "40", null]) expect(parseAward({ ...good, xpCost }, false).ok).toBe(false);
    for (const stockQuantity of [-1, 2.5, "3"]) expect(parseAward({ ...good, stockQuantity }, false).ok).toBe(false);
    expect(parseAward({ ...good, awardType: "CASH" }, false).ok).toBe(false);
    expect(parseAward({ ...good, imageUrl: "javascript:alert(1)" }, false).ok).toBe(false);
    expect(parseAward({ name: "Pen" }, false).ok).toBe(false); // create needs a cost and a type
    expect(parseAward("nope", false).ok).toBe(false);
  });

  it("pos: trims, null stock = unlimited, 0 = none left, blank description and picture clear them", () => {
    const r = parseAward({ ...good, name: "  Pen  ", stockQuantity: null, description: " ", imageUrl: "" }, false);
    expect(r).toEqual({ ok: true, value: { name: "Pen", xpCost: 40, awardType: "STICKER", stockQuantity: null, description: null, imageUrl: null } });
    expect(parseAward({ ...good, stockQuantity: 0 }, false)).toMatchObject({ ok: true, value: { stockQuantity: 0 } });
    expect(parseAward({ ...good, imageUrl: "https://cdn.example.com/a.png" }, false)).toMatchObject({ ok: true, value: { imageUrl: "https://cdn.example.com/a.png" } });
  });

  it("edge: a partial change keeps only the fields sent; centreId and unknown fields are never taken", () => {
    expect(parseAward({ isActive: false, centreId: "c2", id: "x" }, true)).toEqual({ ok: true, value: { isActive: false } });
    expect(parseAward({}, true).ok).toBe(false); // nothing to change
    expect(parseAward({ isActive: "no" }, true).ok).toBe(false);
  });

  it("catalogueWhere: own centre for staff, every centre for a super admin", () => {
    expect(catalogueWhere(admin.user)).toEqual({ centreId: "c1" });
    expect(catalogueWhere(as("SUPER_ADMIN").user)).toEqual({});
  });
});

describe("POST /api/v1/awards", () => {
  it("401 without a session; 403 for tutors (they no longer set prices), students and parents; nothing written", async () => {
    m(auth).mockResolvedValueOnce(null);
    expect((await create(req("POST", good))).status).toBe(401);
    for (const role of ["TEACHER", "STUDENT", "PARENT", "FINANCE_ADMIN"]) {
      m(auth).mockResolvedValueOnce(as(role));
      expect((await create(req("POST", good))).status).toBe(403);
    }
    expect(prisma.award.create).not.toHaveBeenCalled();
  });

  it("400 on a bad body, nothing written", async () => {
    const res = await create(req("POST", { ...good, xpCost: 0 }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/points/i);
    expect(prisma.award.create).not.toHaveBeenCalled();
  });

  it("201: the centre comes from the session (a centreId in the body is ignored), audited with the IP", async () => {
    m(auth).mockResolvedValueOnce(as("CENTER_SUPERVISOR"));
    const res = await create(req("POST", { ...good, centreId: "c2", stockQuantity: 5 }));
    expect(res.status).toBe(201);
    expect(m(prisma.award.create).mock.calls[0][0].data).toEqual({ ...good, stockQuantity: 5, centreId: "c1" });
    expect(m(auditCreate).mock.calls[0]).toEqual(expect.arrayContaining(["Award", "c1", IP]));
  });

  it("edge: a super admin with no centre is told to pick one (400)", async () => {
    m(auth).mockResolvedValueOnce(as("SUPER_ADMIN", { centerId: null }));
    expect((await create(req("POST", good))).status).toBe(400);
    expect(prisma.award.create).not.toHaveBeenCalled();
  });
});

describe("GET /api/v1/awards", () => {
  it("students and parents never get archived prizes, even with isActive=false; staff may ask for them", async () => {
    for (const role of ["STUDENT", "PARENT"]) {
      m(auth).mockResolvedValueOnce(as(role));
      m(prisma.user.findMany).mockResolvedValueOnce([]);
      await list(req("GET", undefined, "http://localhost/api/v1/awards?isActive=false"));
    }
    await list(req("GET", undefined, "http://localhost/api/v1/awards?isActive=false"));
    expect(m(prisma.award.findMany).mock.calls.map((c) => c[0].where.isActive)).toEqual([true, true, false]);
  });

  it("search is escaped (a % matches a %, not everything)", async () => {
    await list(req("GET", undefined, "http://localhost/api/v1/awards?q=50%25_off"));
    expect(m(prisma.award.findMany).mock.calls[0][0].where).toMatchObject({ centreId: "c1", name: { contains: "50\\%\\_off", mode: "insensitive" } });
  });
});

describe("GET /api/v1/awards/[id]", () => {
  it("another centre's prize is 404; a student never sees an archived one", async () => {
    m(prisma.award.findFirst).mockResolvedValueOnce(null);
    expect((await getOne(req("GET"), ctx)).status).toBe(404);
    expect(m(prisma.award.findFirst).mock.calls[0][0].where).toEqual({ id: "w1", centreId: "c1" });
    m(auth).mockResolvedValueOnce(as("STUDENT"));
    m(prisma.award.findFirst).mockResolvedValueOnce(null);
    await getOne(req("GET"), ctx);
    expect(m(prisma.award.findFirst).mock.calls[1][0].where).toEqual({ id: "w1", centreId: "c1", isActive: true });
    expect(m(prisma.award.findFirst).mock.calls[1][0].include.redemptions).toBe(false);
  });

  it("staff who decide redemptions see them scoped by redemptionWhere", async () => {
    expect((await getOne(req("GET"), ctx)).status).toBe(200);
    expect(m(prisma.award.findFirst).mock.calls[0][0].include.redemptions.where).toEqual({ student: { role: "STUDENT", centerId: "c1" } });
  });
});

describe("PATCH /api/v1/awards/[id]", () => {
  it("403 for tutors; 404 for another centre's prize; 400 on a bad change; nothing written", async () => {
    m(auth).mockResolvedValueOnce(as("TEACHER"));
    expect((await PATCH(req("PATCH", { xpCost: 10 }), ctx)).status).toBe(403);
    m(prisma.award.findFirst).mockResolvedValueOnce(null);
    expect((await PATCH(req("PATCH", { xpCost: 10 }), ctx)).status).toBe(404);
    expect(m(prisma.award.findFirst).mock.calls[0][0].where).toEqual({ id: "w1", centreId: "c1" });
    expect((await PATCH(req("PATCH", { stockQuantity: -1 }), ctx)).status).toBe(400);
    expect(prisma.award.update).not.toHaveBeenCalled();
  });

  it("archive = isActive false, audited before → after with the IP", async () => {
    const res = await PATCH(req("PATCH", { isActive: false }), ctx);
    expect(res.status).toBe(200);
    expect(m(prisma.award.update).mock.calls[0][0]).toMatchObject({ where: { id: "w1" }, data: { isActive: false } });
    expect(m(auditUpdate).mock.calls[0].slice(3)).toEqual(["Award", "w1", { isActive: true }, { isActive: false }, "c1", IP]);
  });
});

describe("DELETE /api/v1/awards/[id]", () => {
  it("409 for a prize students have chosen (archive it instead); nothing deleted", async () => {
    m(prisma.awardRedemption.count).mockResolvedValueOnce(2);
    const res = await DELETE(req("DELETE"), ctx);
    expect(res.status).toBe(409);
    expect(prisma.award.delete).not.toHaveBeenCalled();
    expect(prisma.award.update).not.toHaveBeenCalled();
  });

  it("a prize nobody chose is deleted and audited; tutors get 403", async () => {
    expect((await DELETE(req("DELETE"), ctx)).status).toBe(200);
    expect(prisma.award.delete).toHaveBeenCalledWith({ where: { id: "w1" } });
    expect(m(auditDelete).mock.calls[0]).toEqual(expect.arrayContaining(["Award", "w1", "c1", IP]));
    m(auth).mockResolvedValueOnce(as("TEACHER"));
    expect((await DELETE(req("DELETE"), ctx)).status).toBe(403);
  });
});

describe("Prize catalogue (page)", () => {
  const render = async (sp: Record<string, string> = {}) => renderToStaticMarkup(await CataloguePage({ searchParams: Promise.resolve(sp) }));

  it("lists the centre's prizes on the shelf: cost, stock, times chosen, Edit and Archive", async () => {
    m(prisma.award.findMany).mockResolvedValueOnce([
      { ...prize(), _count: { redemptions: 3 } },
      { ...prize({ id: "w2", name: "Book voucher", awardType: "GIFT", xpCost: 300, stockQuantity: 0 }), _count: { redemptions: 0 } },
    ]);
    m(prisma.award.count).mockResolvedValueOnce(2);
    const html = await render();
    expect(m(prisma.award.findMany).mock.calls[0][0].where).toEqual({ centreId: "c1", isActive: true });
    expect(html).toContain("Prize catalogue");
    expect(html).toContain("Sticker pack");
    expect(html).toContain("Unlimited");
    expect(html).toContain("None left");
    expect(html).toContain("Archive");
    expect(html).toContain("/dashboard/supervisor/rewards/catalogue?edit=w1");
    expect(html).toContain("Add a prize");
  });

  it("edge: the Archived filter lists archived prizes with Put back; search is escaped; empty state", async () => {
    m(prisma.award.findMany).mockResolvedValueOnce([{ ...prize({ isActive: false }), _count: { redemptions: 1 } }]);
    m(prisma.award.count).mockResolvedValueOnce(1);
    const html = await render({ shelf: "archived", q: "50%" });
    expect(m(prisma.award.findMany).mock.calls[0][0].where).toEqual({ centreId: "c1", isActive: false, name: { contains: "50\\%", mode: "insensitive" } });
    expect(html).toContain("Put back on the shelf");
    m(prisma.award.findMany).mockResolvedValueOnce([]);
    expect(await render()).toContain("No prizes yet");
  });

  it("?edit= opens the form for that prize (own centre only); a closed prize shop is explained", async () => {
    m(gamificationFor).mockResolvedValueOnce({ enabled: true, prizeShop: false });
    const html = await render({ edit: "w1" });
    expect(m(prisma.award.findFirst).mock.calls[0][0].where).toEqual({ id: "w1", centreId: "c1" });
    expect(html).toContain("Edit “Sticker pack”");
    expect(html).toContain("prize shop is off");
  });

  it("tutors, students and parents are sent home", async () => {
    for (const role of ["TEACHER", "STUDENT", "PARENT"]) {
      m(auth).mockResolvedValueOnce(as(role));
      await expect(render()).rejects.toThrow("redirect /dashboard");
    }
  });

  it("menu card for centre admins and supervisors only; crumb under Rewards to hand out; linked from that page for managers", async () => {
    const href = "/dashboard/supervisor/rewards/catalogue";
    for (const role of ["CENTER_ADMIN", "CENTER_SUPERVISOR"]) {
      expect(getActionCardsForRole(role as "CENTER_ADMIN").some((c) => c.href === href)).toBe(true);
    }
    expect(getActionCardsForRole("TEACHER").some((c) => c.href === href)).toBe(false);
    expect(crumbsFor(href, "CENTER_ADMIN", {}).map((c) => c.label)).toEqual(["Home", "Rewards to hand out", "Prize catalogue"]);

    m(prisma.awardRedemption.findMany).mockResolvedValue([]);
    m(prisma.awardRedemption.count).mockResolvedValue(0);
    const desk = renderToStaticMarkup(await RewardsPage({ searchParams: Promise.resolve({}) }));
    expect(desk).toContain(href);
    m(auth).mockResolvedValueOnce(as("TEACHER"));
    const tutor = renderToStaticMarkup(await TutorRewardsPage({ searchParams: Promise.resolve({}) }));
    expect(tutor).not.toContain(href);
  });
});

describe("student prize shelf", () => {
  it("shows only prizes on the shelf (archived ones are hidden)", async () => {
    m(auth).mockResolvedValueOnce(as("STUDENT", { id: "s1" }));
    m(prisma.gamificationProfile.findUnique).mockResolvedValueOnce({ xp: 0, totalXP: 100 });
    m(prisma.awardRedemption.findMany).mockResolvedValueOnce([]);
    await StudentPrizes();
    expect(m(prisma.award.findMany).mock.calls[0][0].where).toEqual({ centreId: "c1", isActive: true });
  });
});
