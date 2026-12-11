// @featuretrace:reward-redemptions — AUD-ui-2 (+2b tutors): deciding a redemption (centre, rbac, one decision, refund on reject, who is told).
// Layer: test
// Data flow: mocked session + Prisma → routes and page → assertions on writes, notices and markup (centre-scoped)
// Related: app/api/v1/award-redemptions/[id]/route.ts, app/api/v1/awards/[id]/redeem/route.ts, lib/rewards/redemptions.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditApprove, auditReject, auditCreate } from "@/lib/audit";
import { refundXP, deductXP } from "@/lib/gamification-utils";
import { notifyAll, settleNotifications } from "@/lib/notifications-db";
import { createNotification, SETTLED_TYPES } from "@/lib/notifications";
import { parseDecision, redemptionWhere } from "@/lib/rewards/redemptions";
import { studentTutorWhere } from "@/lib/tutor-students";
import { PATCH } from "@/app/api/v1/award-redemptions/[id]/route";
import { POST as redeem } from "@/app/api/v1/awards/[id]/redeem/route";
import { renderToStaticMarkup } from "react-dom/server";
import RewardsPage from "@/app/dashboard/supervisor/rewards/page";
import TutorRewardsPage from "@/app/dashboard/tutor/rewards/page";
import { getActionCardsForRole } from "@/components/dashboard/config/dashboardActions";
import { crumbsFor } from "@/lib/navigation";


vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }), usePathname: () => "/dashboard/supervisor/rewards", redirect: vi.fn((to: string) => { throw new Error(`redirect ${to}`); }) }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditApprove: vi.fn(), auditReject: vi.fn(), auditCreate: vi.fn() }));
vi.mock("@/lib/gamification-utils", () => ({
  refundXP: vi.fn(),
  deductXP: vi.fn(),
  InsufficientXPError: class extends Error {},
}));
vi.mock("@/lib/gamification-settings", () => ({ gamificationFor: vi.fn(async () => ({ enabled: true, prizeShop: true })) }));
vi.mock("@/lib/notifications-db", () => ({ notifyAll: vi.fn(async () => 1), settleNotifications: vi.fn(async () => 1) }));
vi.mock("@/lib/prisma", () => {
  const db = {
    awardRedemption: { findUnique: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn(), create: vi.fn(), findUniqueOrThrow: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    center: { findUnique: vi.fn() },
    award: { findUnique: vi.fn(), updateMany: vi.fn() },
    user: { findUnique: vi.fn(), findMany: vi.fn() },
    $transaction: vi.fn(),
  };
  return { prisma: db };
});

const m = <T>(fn: T) => fn as unknown as Mock;
const admin = { user: { id: "a1", name: "Ada Admin", role: "CENTER_ADMIN", centerId: "c1" } };
const req = (body: unknown) => new NextRequest("http://localhost/api/v1/award-redemptions/r1", { method: "PATCH", body: JSON.stringify(body) });
const decide = (body: unknown) => PATCH(req(body), { params: Promise.resolve({ id: "r1" }) });
const pending = (over: Record<string, unknown> = {}) => ({
  id: "r1", status: "PENDING", studentId: "s1", awardId: "w1", xpSpent: 40,
  award: { name: "Sticker pack", isActive: true },
  student: { name: "Sam Student", centerId: "c1", parentId: "p1" },
  ...over,
});
const told = () => m(notifyAll).mock.calls.flatMap((c) => c[0] as { type: string; userId: string; message: string }[]);

beforeEach(() => {
  vi.resetAllMocks();
  m(auth).mockResolvedValue(admin);
  m(prisma.$transaction).mockImplementation(async (fn: (tx: typeof prisma) => unknown) => fn(prisma));
  m(prisma.awardRedemption.findFirst).mockResolvedValue(pending());
  m(prisma.awardRedemption.updateMany).mockResolvedValue({ count: 1 });
  m(notifyAll).mockResolvedValue(1);
});

describe("PATCH /api/v1/award-redemptions/[id]: who may decide", () => {
  it("401 without a session; 403 for students, parents, assessors and finance admins", async () => {
    m(auth).mockResolvedValueOnce(null);
    expect((await decide({ status: "FULFILLED" })).status).toBe(401);
    for (const role of ["STUDENT", "PARENT", "ASSESSOR", "FINANCE_ADMIN"]) {
      m(auth).mockResolvedValueOnce({ user: { ...admin.user, role } });
      expect((await decide({ status: "FULFILLED" })).status).toBe(403);
    }
    expect(prisma.awardRedemption.updateMany).not.toHaveBeenCalled();
  });

  it("404 for another centre's redemption (not 403: its existence is not told), and nothing changes", async () => {
    m(prisma.awardRedemption.findFirst).mockResolvedValueOnce(null);
    expect((await decide({ status: "FULFILLED" })).status).toBe(404);
    expect(m(prisma.awardRedemption.findFirst).mock.calls[0][0].where).toEqual({ id: "r1", student: { role: "STUDENT", centerId: "c1" } });
    expect(prisma.awardRedemption.updateMany).not.toHaveBeenCalled();
    expect(notifyAll).not.toHaveBeenCalled();
  });

  it("supervisors decide too", async () => {
    m(auth).mockResolvedValueOnce({ user: { ...admin.user, role: "CENTER_SUPERVISOR" } });
    expect((await decide({ status: "FULFILLED" })).status).toBe(200);
  });

  it("AUD-ui-2b: a tutor decides in their centre (audited, family told), and gets 404 for another centre's", async () => {
    m(auth).mockResolvedValue({ user: { id: "t1", name: "Tia Tutor", role: "TEACHER", centerId: "c1" } });
    expect((await decide({ status: "REJECTED", notes: "Out of stock" })).status).toBe(200);
    expect(m(prisma.awardRedemption.findFirst).mock.calls[0][0].where).toEqual({ id: "r1", student: { role: "STUDENT", centerId: "c1" } });
    expect(refundXP).toHaveBeenCalledTimes(1);
    expect(m(auditReject).mock.calls[0].slice(0, 3)).toEqual(["t1", "Tia Tutor", "TEACHER"]);
    expect(told().map((n) => n.userId)).toEqual(["s1", "p1"]);

    m(auth).mockResolvedValue({ user: { id: "t2", name: "Other", role: "TEACHER", centerId: "c2" } });
    m(prisma.awardRedemption.findFirst).mockResolvedValueOnce(null);
    expect((await decide({ status: "FULFILLED" })).status).toBe(404);
    expect(m(prisma.awardRedemption.findFirst).mock.calls[1][0].where).toEqual({ id: "r1", student: { role: "STUDENT", centerId: "c2" } });
    expect(prisma.awardRedemption.updateMany).toHaveBeenCalledTimes(1);
  });

  it("AUD-ui-2b: a tutor's second decision is 409 (no second refund)", async () => {
    m(auth).mockResolvedValue({ user: { id: "t1", name: "Tia Tutor", role: "TEACHER", centerId: "c1" } });
    m(prisma.awardRedemption.findFirst).mockResolvedValueOnce(pending({ status: "REJECTED" }));
    expect((await decide({ status: "REJECTED", notes: "again" })).status).toBe(409);
    expect(refundXP).not.toHaveBeenCalled();
  });

  it("redemptionWhere: centre for staff and tutors (switch off), every centre for a super admin", async () => {
    expect(await redemptionWhere({ id: "t1", role: "TEACHER", centerId: "c1" })).toEqual({ student: { role: "STUDENT", centerId: "c1" } });
    expect(await redemptionWhere({ id: "a1", role: "CENTER_ADMIN", centerId: "c1" })).toEqual({ student: { role: "STUDENT", centerId: "c1" } });
    expect(await redemptionWhere({ id: "x", role: "SUPER_ADMIN", centerId: "c1" })).toEqual({});
  });
});

describe("PATCH: one decision only", () => {
  it("409 when already decided, with no refund and nobody told", async () => {
    m(prisma.awardRedemption.findFirst).mockResolvedValueOnce(pending({ status: "FULFILLED" }));
    expect((await decide({ status: "REJECTED", notes: "x" })).status).toBe(409);
    expect(refundXP).not.toHaveBeenCalled();
    expect(notifyAll).not.toHaveBeenCalled();
  });

  it("409 when a second decider wins the race (the conditional flip matches nothing)", async () => {
    m(prisma.awardRedemption.updateMany).mockResolvedValueOnce({ count: 0 });
    expect((await decide({ status: "REJECTED", notes: "Out of stock" })).status).toBe(409);
    expect(refundXP).not.toHaveBeenCalled();
    expect(settleNotifications).not.toHaveBeenCalled();
    expect(notifyAll).not.toHaveBeenCalled();
  });

  it("400 for a bad status or a rejection without a reason", async () => {
    expect((await decide({ status: "PENDING" })).status).toBe(400);
    expect((await decide({ status: "REJECTED" })).status).toBe(400);
    expect((await decide({ status: "REJECTED", notes: "   " })).status).toBe(400);
  });
});

describe("PATCH: fulfil", () => {
  it("flips PENDING → FULFILLED with fulfilledAt, settles the desk notice, audits with the IP, tells student and parent once", async () => {
    const res = await decide({ status: "FULFILLED" });
    expect(res.status).toBe(200);
    const flip = m(prisma.awardRedemption.updateMany).mock.calls[0][0];
    expect(flip.where).toEqual({ id: "r1", status: "PENDING" });
    expect(flip.data.status).toBe("FULFILLED");
    expect(flip.data.fulfilledAt).toBeInstanceOf(Date);
    expect(refundXP).not.toHaveBeenCalled();
    expect(m(settleNotifications).mock.calls[0].slice(0, 3)).toEqual(["REDEMPTION_WAITING", "redemptionId", ["r1"]]);
    expect(auditApprove).toHaveBeenCalledTimes(1);
    expect(m(auditApprove).mock.calls[0][7]).toBe("c1");
    expect(told().map((n) => [n.type, n.userId])).toEqual([["REDEMPTION_DECIDED", "s1"], ["CHILD_REDEMPTION_DECIDED", "p1"]]);
    expect(notifyAll).toHaveBeenCalledTimes(1);
  });

  it("a student with no parent: only the student is told", async () => {
    m(prisma.awardRedemption.findFirst).mockResolvedValueOnce(pending({ student: { name: "Sam", centerId: "c1", parentId: null } }));
    await decide({ status: "FULFILLED" });
    expect(told().map((n) => n.userId)).toEqual(["s1"]);
  });
});

describe("PATCH: reject", () => {
  it("refunds the points spent (once, keyed by the redemption), restores stock, keeps the reason, tells the family why", async () => {
    expect((await decide({ status: "REJECTED", notes: "Out of stock" })).status).toBe(200);
    const flip = m(prisma.awardRedemption.updateMany).mock.calls[0][0];
    expect(flip.data).toMatchObject({ status: "REJECTED", fulfilledAt: null, notes: "Out of stock" });
    expect(m(refundXP).mock.calls[0].slice(0, 4)).toEqual(["s1", 40, "Award redemption rejected", "r1"]);
    expect(m(prisma.award.updateMany).mock.calls[0][0]).toEqual({ where: { id: "w1", stockQuantity: { not: null } }, data: { stockQuantity: { increment: 1 } } });
    expect(auditReject).toHaveBeenCalledTimes(1);
    expect(told()[0].message).toBe('"Sticker pack" was not approved: Out of stock. Your 40 Mastery points are back.');
  });
});

describe("PATCH: edge", () => {
  it("a prize archived after the request can still be handed out or turned down", async () => {
    m(prisma.awardRedemption.findFirst).mockResolvedValue(pending({ award: { name: "Old prize", isActive: false } }));
    expect((await decide({ status: "FULFILLED" })).status).toBe(200);
    m(prisma.awardRedemption.findFirst).mockResolvedValue(pending({ award: { name: "Old prize", isActive: false } }));
    expect((await decide({ status: "REJECTED", notes: "No longer offered" })).status).toBe(200);
    expect(refundXP).toHaveBeenCalledTimes(1);
  });
});

describe("POST /api/v1/awards/[id]/redeem tells the desk", () => {
  const post = () => redeem(new NextRequest("http://localhost/api/v1/awards/w1/redeem", { method: "POST" }), { params: Promise.resolve({ id: "w1" }) });
  beforeEach(() => {
    m(auth).mockResolvedValue({ user: { id: "s1", name: "Sam Student", role: "STUDENT", centerId: "c1" } });
    m(prisma.award.findUnique).mockResolvedValue({ id: "w1", name: "Sticker pack", xpCost: 40, isActive: true, stockQuantity: null, centreId: "c1" });
    m(prisma.user.findUnique).mockResolvedValue({ id: "s1", name: "Sam Student", role: "STUDENT", centerId: "c1" });
    m(prisma.awardRedemption.create).mockResolvedValue({ id: "r1" });
    m(prisma.awardRedemption.findUniqueOrThrow).mockResolvedValue({ id: "r1" });
    m(prisma.user.findMany).mockResolvedValue([{ id: "a1", role: "CENTER_ADMIN" }, { id: "sv1", role: "CENTER_SUPERVISOR" }, { id: "t1", role: "TEACHER" }]);
  });

  it("a student's choice spends the points, is audited and tells the centre's active admins and supervisors, and the student's own tutors", async () => {
    expect((await post()).status).toBe(201);
    expect(deductXP).toHaveBeenCalledTimes(1);
    expect(auditCreate).toHaveBeenCalledTimes(1);
    const where = m(prisma.user.findMany).mock.calls[0][0].where;
    expect(where).toMatchObject({ centerId: "c1", deactivatedAt: null });
    // Admins and supervisors by role; tutors only when they teach this student (not every tutor in the centre).
    expect([...where.OR[0].role.in].sort()).toEqual(["CENTER_ADMIN", "CENTER_SUPERVISOR"]);
    expect(where.OR[1]).toEqual(studentTutorWhere("s1", "c1"));
    expect(where.OR).toHaveLength(2);
    expect(told().map((n) => [n.type, n.userId, n.link])).toEqual([
      ["REDEMPTION_WAITING", "a1", "/dashboard/supervisor/rewards"],
      ["REDEMPTION_WAITING", "sv1", "/dashboard/supervisor/rewards"],
      ["REDEMPTION_WAITING", "t1", "/dashboard/tutor/rewards"],
    ]);
  });

  it("a failed staff lookup after the redemption is saved still answers 201 (nobody told, nothing undone)", async () => {
    m(prisma.user.findMany).mockRejectedValueOnce(new Error("db down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await post()).status).toBe(201);
    expect(told()).toEqual([]);
  });

  it("parents and tutors can't redeem (403)", async () => {
    for (const role of ["PARENT", "TEACHER"]) {
      m(auth).mockResolvedValueOnce({ user: { id: "x", name: "X", role, centerId: "c1" } });
      expect((await post()).status).toBe(403);
    }
    expect(deductXP).not.toHaveBeenCalled();
  });
});

describe("rules", () => {
  it("parseDecision: a note on a fulfilment is optional; a reason is trimmed and capped", () => {
    expect(parseDecision({ status: "FULFILLED" })).toEqual({ ok: true, value: { status: "FULFILLED", notes: null } });
    expect(parseDecision({ status: "REJECTED", notes: "  Gone " })).toEqual({ ok: true, value: { status: "REJECTED", notes: "Gone" } });
    expect(parseDecision({ status: "REJECTED", notes: "x".repeat(501) }).ok).toBe(false);
    expect(parseDecision(null).ok).toBe(false);
  });

  it("the desk notice settles; the family's notices are information", () => {
    expect(SETTLED_TYPES).toContain("REDEMPTION_WAITING");
    expect(SETTLED_TYPES).not.toContain("REDEMPTION_DECIDED");
    expect(createNotification("REDEMPTION_WAITING", "a1", { studentName: "Sam", awardName: "Stickers", points: 40 }).link).toBe("/dashboard/supervisor/rewards");
    expect(createNotification("REDEMPTION_DECIDED", "s1", { decision: "FULFILLED", awardName: "Stickers" }).message).toBe('"Stickers" is yours. Enjoy it!');
  });
});

describe("Rewards to hand out (page)", () => {
  const render = async (tab?: string) => renderToStaticMarkup(await RewardsPage({ searchParams: Promise.resolve({ tab }) }));
  beforeEach(() => {
    m(prisma.center.findUnique).mockResolvedValue({ timezone: "Australia/Sydney" });
    m(prisma.awardRedemption.count).mockResolvedValue(1);
  });

  it("lists waiting prizes for the caller's centre with Hand out / Turn down, in centre time; an archived prize is marked", async () => {
    m(prisma.awardRedemption.findMany).mockResolvedValue([
      { id: "r1", status: "PENDING", xpSpent: 40, redeemedAt: new Date("2026-12-10T23:30:00Z"), fulfilledAt: null, notes: null, award: { name: "Sticker pack", isActive: false }, student: { name: "Sam Student" } },
    ]);
    const html = await render();
    expect(m(prisma.awardRedemption.findMany).mock.calls[0][0].where).toEqual({ student: { role: "STUDENT", centerId: "c1" }, status: "PENDING" });
    expect(html).toContain("Sam Student · Sticker pack");
    expect(html).toContain("40 Mastery points");
    expect(html).toContain("11 Dec 2026"); // 10:30 am Sydney, the next day in UTC terms
    expect(html).toContain("Hand out");
    expect(html).toContain("Turn down");
    expect(html).toContain("No longer on the shelf");
  });

  it("empty state; the Done tab shows decisions without buttons", async () => {
    m(prisma.awardRedemption.findMany).mockResolvedValueOnce([]);
    expect(await render()).toContain("No prizes waiting");
    m(prisma.awardRedemption.findMany).mockResolvedValueOnce([
      { id: "r2", status: "REJECTED", xpSpent: 40, redeemedAt: new Date(), fulfilledAt: null, notes: "Out of stock", award: { name: "Ball", isActive: true }, student: { name: "Sam" } },
    ]);
    const html = await render("done");
    expect(html).toContain("Turned down, points given back: Out of stock");
    expect(html).not.toContain("Hand out");
  });

  it("students, parents and finance admins are sent home", async () => {
    for (const role of ["STUDENT", "PARENT", "FINANCE_ADMIN"]) {
      m(auth).mockResolvedValueOnce({ user: { ...admin.user, role } });
      await expect(render()).rejects.toThrow("redirect /dashboard");
    }
  });

  it("AUD-ui-2b: tutors get the same screen at /dashboard/tutor/rewards (centre-wide), with its own tabs, menu card and crumb", async () => {
    m(auth).mockResolvedValue({ user: { id: "t1", name: "Tia Tutor", role: "TEACHER", centerId: "c1" } });
    m(prisma.awardRedemption.findMany).mockResolvedValue([
      { id: "r1", status: "PENDING", xpSpent: 40, redeemedAt: new Date(), fulfilledAt: null, notes: null, award: { name: "Sticker pack", isActive: true }, student: { name: "Sam Student" } },
    ]);
    const html = renderToStaticMarkup(await TutorRewardsPage({ searchParams: Promise.resolve({}) }));
    expect(m(prisma.awardRedemption.findMany).mock.calls[0][0].where).toEqual({ student: { role: "STUDENT", centerId: "c1" }, status: "PENDING" });
    expect(html).toContain("Rewards to hand out");
    expect(html).toContain("Hand out");
    expect(html).toContain('href="/dashboard/tutor/rewards?tab=done"');
    expect(html).not.toContain("/dashboard/supervisor/rewards");
    expect(getActionCardsForRole("TEACHER").map((a) => a.href)).toContain("/dashboard/tutor/rewards");
    expect(crumbsFor("/dashboard/tutor/rewards", "TEACHER", {}).map((c) => c.label)).toEqual(["Home", "Rewards to hand out"]);
  });

  it("AUD-ui-2b: students and parents are sent home from the tutor screen too", async () => {
    for (const role of ["STUDENT", "PARENT"]) {
      m(auth).mockResolvedValueOnce({ user: { ...admin.user, role } });
      await expect(TutorRewardsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("redirect /dashboard");
    }
  });
});
