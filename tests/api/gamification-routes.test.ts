// @featuretrace:gamification — Route rules: one XP write path, badge awards by definition, manual XP source.
// Layer: test
// Related: lib/gamification-utils.ts, app/api/gamification/award-badge/route.ts, app/api/gamification/award-xp/route.ts
import type { Mock } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate } from "@/lib/audit";
import { awardXP } from "@/lib/gamification-utils";
import { POST as awardBadge } from "@/app/api/gamification/award-badge/route";
import { POST as awardXp } from "@/app/api/gamification/award-xp/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn() }));
vi.mock("@/lib/gamification-utils", () => ({ awardXP: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    badgeDefinition: { findUnique: vi.fn() },
    badgeAward: { createMany: vi.fn(), findUnique: vi.fn(), findUniqueOrThrow: vi.fn() },
    gamificationProfile: { findUnique: vi.fn() },
    center: { findUnique: vi.fn() },
  },
}));

const m = <T>(fn: T) => fn as unknown as Mock;
const tutor = { user: { id: "t1", name: "Tutor", role: "TEACHER", centerId: "c1" } };
const post = (url: string, body: unknown) => new NextRequest(`http://localhost${url}`, { method: "POST", body: JSON.stringify(body) });
const badge = (body: unknown) => awardBadge(post("/api/gamification/award-badge", body));

beforeEach(() => {
  vi.resetAllMocks();
  m(auth).mockResolvedValue(tutor);
  m(prisma.user.findUnique).mockResolvedValue({ id: "s1", centerId: "c1", role: "STUDENT" });
  m(prisma.badgeDefinition.findUnique).mockResolvedValue({ id: "b1", name: "First Steps", isActive: true });
  m(prisma.badgeAward.createMany).mockResolvedValue({ count: 1 });
  m(prisma.badgeAward.findUnique).mockResolvedValue({ id: "a1", userId: "s1", badgeId: "b1" });
  m(prisma.badgeAward.findUniqueOrThrow).mockResolvedValue({ id: "a1", userId: "s1", badgeId: "b1" });
  m(prisma.center.findUnique).mockResolvedValue({ settings: null });
});

describe("rewards switched off for the student's centre", () => {
  beforeEach(() => m(prisma.center.findUnique).mockResolvedValue({ settings: { gamification: { enabled: false, prizeShop: false } } }));

  it("award-badge and award-xp refuse with 403 and write nothing", async () => {
    expect((await badge({ userId: "s1", badgeId: "b1" })).status).toBe(403);
    expect((await awardXp(post("/api/gamification/award-xp", { userId: "s1", xp: 10 }))).status).toBe(403);
    expect(prisma.badgeAward.createMany).not.toHaveBeenCalled();
    expect(awardXP).not.toHaveBeenCalled();
  });

  it("reads the switch from the student's centre, not the caller's", async () => {
    await badge({ userId: "s1", badgeId: "b1" });
    expect(m(prisma.center.findUnique).mock.calls[0][0]).toMatchObject({ where: { id: "c1" } });
  });
});

describe("POST /api/gamification/award-badge", () => {
  it("401 without a session, 403 for students and parents", async () => {
    m(auth).mockResolvedValueOnce(null);
    expect((await badge({ userId: "s1", badgeId: "b1" })).status).toBe(401);
    for (const role of ["STUDENT", "PARENT"]) {
      m(auth).mockResolvedValueOnce({ user: { ...tutor.user, role } });
      expect((await badge({ userId: "s1", badgeId: "b1" })).status).toBe(403);
    }
  });

  it("400 without userId or badgeId; free-text badge names are no longer accepted", async () => {
    expect((await badge({ userId: "s1" })).status).toBe(400);
    expect((await badge({ userId: "s1", name: "Made up", type: "SPECIAL" })).status).toBe(400);
  });

  it("403 across centres, 400 for non-students, 404 for unknown or inactive badges", async () => {
    m(prisma.user.findUnique).mockResolvedValueOnce({ id: "s1", centerId: "other", role: "STUDENT" });
    expect((await badge({ userId: "s1", badgeId: "b1" })).status).toBe(403);
    m(prisma.user.findUnique).mockResolvedValueOnce({ id: "p1", centerId: "c1", role: "PARENT" });
    expect((await badge({ userId: "p1", badgeId: "b1" })).status).toBe(400);
    m(prisma.badgeDefinition.findUnique).mockResolvedValueOnce(null);
    expect((await badge({ userId: "s1", badgeId: "nope" })).status).toBe(404);
    m(prisma.badgeDefinition.findUnique).mockResolvedValueOnce({ id: "b1", isActive: false });
    expect((await badge({ userId: "s1", badgeId: "b1" })).status).toBe(404);
    expect(prisma.badgeAward.createMany).not.toHaveBeenCalled();
  });

  it("awards once and audits with the student's centre", async () => {
    const res = await badge({ userId: "s1", badgeId: "b1", centreId: "evil" });
    expect(res.status).toBe(201);
    expect(prisma.badgeAward.createMany).toHaveBeenCalledWith({ data: [{ userId: "s1", badgeId: "b1" }], skipDuplicates: true });
    expect(m(auditCreate).mock.calls[0][6]).toBe("c1");
  });

  it("re-awarding the same badge is a 200 no-op and is not audited", async () => {
    m(prisma.badgeAward.createMany).mockResolvedValueOnce({ count: 0 });
    const res = await badge({ userId: "s1", badgeId: "b1" });
    expect(res.status).toBe(200);
    expect(auditCreate).not.toHaveBeenCalled();
  });
});

describe("award-badge never answers with an empty body", () => {
  it("500 (not a null 201) if the award vanishes between write and read", async () => {
    m(prisma.badgeAward.findUniqueOrThrow).mockRejectedValue(new Error("No BadgeAward found"));
    const res = await badge({ userId: "s1", badgeId: "b1" });
    expect(res.status).toBe(500);
  });
});

describe("POST /api/gamification/award-xp", () => {
  it("records manual awards as TUTOR_RECOGNITION, whatever source the client sends", async () => {
    m(awardXP).mockResolvedValue({ level: 1, xp: 10, totalXP: 10 });
    const res = await awardXp(post("/api/gamification/award-xp", { userId: "s1", xp: 10, source: "QUIZ_PERFECT" }));
    expect(res.status).toBe(200);
    expect(m(awardXP).mock.calls[0][3]).toBe("TUTOR_RECOGNITION");
  });
});

describe("single XP write path", () => {
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((n) => {
      const p = path.join(dir, n);
      return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(n) ? [p] : [];
    });

  it("no route or page writes the XP ledger or XP totals directly", () => {
    const offenders = [...files("app"), ...files("lib")]
      .filter((f) => f !== path.join("lib", "gamification-utils.ts"))
      .filter((f) => {
        const src = readFileSync(f, "utf8");
        return /xPTransaction\.(create|createMany|update|upsert)\b/.test(src) || /(xp|totalXP):\s*\{\s*(increment|decrement)/.test(src);
      });
    expect(offenders).toEqual([]);
  });
});
