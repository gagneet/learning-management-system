// @featuretrace:gamification — Centre switch: rewards on/off and prize shop on/off (GAM-3a, for evaluation with and without gamification).
// Layer: test
// Related: lib/gamification-settings.ts, app/api/academic/centre-settings/gamification/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import {
  DEFAULT_GAMIFICATION_SETTINGS,
  parseGamificationSettingsInput,
  readGamificationSettings,
} from "@/lib/gamification-settings";
import { GET, PUT } from "@/app/api/academic/centre-settings/gamification/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { center: { findUnique: vi.fn(), update: vi.fn() } } }));

const m = <T>(fn: T) => fn as unknown as Mock;
const admin = { user: { id: "a1", name: "Admin", role: "CENTER_ADMIN", centerId: "c1" } };
const put = (body: unknown) =>
  PUT(new NextRequest("http://localhost/api/academic/centre-settings/gamification", { method: "PUT", body: JSON.stringify(body) }));

beforeEach(() => {
  vi.resetAllMocks();
  m(auth).mockResolvedValue(admin);
  m(prisma.center.findUnique).mockResolvedValue({ settings: { tutoring: { maxGroupSize: 6 } } });
  m(prisma.center.update).mockResolvedValue({});
});

describe("readGamificationSettings", () => {
  it("defaults: rewards on, prize shop off", () => {
    expect(DEFAULT_GAMIFICATION_SETTINGS).toEqual({ enabled: true, prizeShop: false });
    for (const raw of [null, undefined, "x", [], {}, { gamification: "on" }, { gamification: { enabled: "yes" } }]) {
      expect(readGamificationSettings(raw)).toEqual({ enabled: true, prizeShop: false });
    }
  });

  it("reads stored booleans", () => {
    expect(readGamificationSettings({ gamification: { enabled: false, prizeShop: false } })).toEqual({ enabled: false, prizeShop: false });
    expect(readGamificationSettings({ gamification: { enabled: true, prizeShop: true } })).toEqual({ enabled: true, prizeShop: true });
  });

  it("the shop is never open while rewards are off", () => {
    expect(readGamificationSettings({ gamification: { enabled: false, prizeShop: true } })).toEqual({ enabled: false, prizeShop: false });
  });
});

describe("parseGamificationSettingsInput", () => {
  it("rejects missing or non-boolean fields", () => {
    for (const bad of [null, {}, { enabled: true }, { enabled: "true", prizeShop: false }, { enabled: true, prizeShop: 1 }]) {
      expect(parseGamificationSettingsInput(bad).ok).toBe(false);
    }
  });

  it("accepts two booleans", () => {
    expect(parseGamificationSettingsInput({ enabled: false, prizeShop: false })).toEqual({ ok: true, value: { enabled: false, prizeShop: false } });
  });
});

describe("/api/academic/centre-settings/gamification", () => {
  it("GET: 401 signed out; returns the centre's settings", async () => {
    m(auth).mockResolvedValueOnce(null);
    expect((await GET()).status).toBe(401);
    m(auth).mockResolvedValueOnce({ user: { id: "s1", name: "Ava", role: "STUDENT", centerId: "c1" } });
    expect((await GET()).status).toBe(403); // settings are for centre managers
    const res = await GET();
    expect(await res.json()).toEqual({ gamification: { enabled: true, prizeShop: false } });
  });

  it("PUT: 401 signed out, 403 for tutors, 400 for a bad body, 403 for a centreId in the body", async () => {
    m(auth).mockResolvedValueOnce(null);
    expect((await put({ enabled: false, prizeShop: false })).status).toBe(401);
    m(auth).mockResolvedValueOnce({ user: { ...admin.user, role: "TEACHER" } });
    expect((await put({ enabled: false, prizeShop: false })).status).toBe(403);
    expect((await put({ enabled: "no" })).status).toBe(400);
    expect((await put({ enabled: false, prizeShop: false, centreId: "other" })).status).toBe(403);
    expect(prisma.center.update).not.toHaveBeenCalled();
  });

  it("PUT: saves into the session's centre, keeps other settings, and audits", async () => {
    const res = await put({ enabled: false, prizeShop: false });
    expect(res.status).toBe(200);
    expect(prisma.center.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { settings: { tutoring: { maxGroupSize: 6 }, gamification: { enabled: false, prizeShop: false } } },
    });
    expect(m(auditUpdate).mock.calls[0][7]).toBe("c1");
  });
});

describe("prize shop switch on redeem", () => {
  // Loaded lazily so this file's prisma mock gains `award` only for these tests.
  const redeem = (id: string) =>
    import("@/app/api/v1/awards/[id]/redeem/route").then(({ POST }) =>
      POST(new NextRequest(`http://localhost/api/v1/awards/${id}/redeem`, { method: "POST" }), { params: Promise.resolve({ id }) }),
    );
  const db = prisma as unknown as { award: { findUnique: Mock }; $transaction: Mock };

  beforeEach(() => {
    m(auth).mockResolvedValue({ user: { id: "s1", name: "Ava", role: "STUDENT", centerId: "c1" } });
    db.award = { findUnique: vi.fn().mockResolvedValue({ id: "w1", name: "Sticker", xpCost: 50, isActive: true, stockQuantity: null, centreId: "c1" }) };
    db.$transaction = vi.fn();
  });

  it("404 and no XP spent while the shop is off (the default)", async () => {
    m(prisma.center.findUnique).mockResolvedValue({ settings: null });
    expect((await redeem("w1")).status).toBe(404);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("404 when rewards are off even if the shop flag is on", async () => {
    m(prisma.center.findUnique).mockResolvedValue({ settings: { gamification: { enabled: false, prizeShop: true } } });
    expect((await redeem("w1")).status).toBe(404);
  });
});
