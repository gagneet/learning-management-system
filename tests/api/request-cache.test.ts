// @featuretrace:request-cache — AUD-performance-7 (P-L4): one Center row and one "me" row per server render.
// Layer: test
// Data flow: tests → lib/request-cache.ts (centreRow, studentMe) via centreTimezone, closeSettingsFor, supervisorMoneyFor,
//            gamificationFor, privacyFor, tutorsOwnOnlyFor and the run-sheet loaders (centre-scoped)
// Related: lib/request-cache.ts
import { prisma } from "@/lib/prisma";
import { loadEarlierUnresolved, loadEarlierWrapUps, loadTodaysSessions } from "@/lib/tutoring/run-sheet-load";
import { supervisorMoneyFor } from "@/lib/supervisor-money";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { closeSettingsFor } from "@/lib/tutoring/close-settings";
import { gamificationFor } from "@/lib/gamification-settings";
import { privacyFor } from "@/lib/centre-privacy";
import { tutorsOwnOnlyFor } from "@/lib/tutor-student-access";
import { studentMe } from "@/lib/request-cache";

// Outside a server render React's cache() is a pass-through; this stands in for one render's request scope.
const scope = vi.hoisted(() => ({ maps: [] as Map<string, unknown>[] }));
vi.mock("react", async () => ({
  ...(await vi.importActual<object>("react")),
  cache: <A extends unknown[], R>(fn: (...args: A) => R) => {
    const memo = new Map<string, unknown>();
    scope.maps.push(memo);
    return (...args: A): R => {
      const key = JSON.stringify(args);
      if (!memo.has(key)) memo.set(key, fn(...args));
      return memo.get(key) as R;
    };
  },
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    center: { findUnique: vi.fn() },
    platformSetting: { findUnique: vi.fn() },
    session: { findMany: vi.fn() },
    catchUpPackage: { findMany: vi.fn() },
    user: { findUnique: vi.fn() },
  },
}));

const m = (fn: unknown) => fn as ReturnType<typeof vi.fn>;
const now = new Date("2026-12-07T06:00:00Z");
const settings = { supervisorCanSeeMoney: true, sessionClose: { wrapUpDays: 3 }, gamification: { enabled: false, prizeShop: false } };

beforeEach(() => {
  scope.maps.forEach((map) => map.clear()); // a new render
  vi.clearAllMocks();
  m(prisma.center.findUnique).mockResolvedValue({ timezone: "Australia/Perth", settings });
  m(prisma.platformSetting.findUnique).mockResolvedValue(null);
  m(prisma.session.findMany).mockResolvedValue([]);
  m(prisma.catchUpPackage.findMany).mockResolvedValue([]);
  m(prisma.user.findUnique).mockResolvedValue({ dateOfBirth: null, avatar: "a.png", name: "Ava", accessibilitySettings: null });
});

describe("one Center read per render", () => {
  it("Supervisor Today (sessions, earlier wrap-ups, earlier unresolved, shell money flag) reads the centre once", async () => {
    await Promise.all([
      loadTodaysSessions(null, "c1", now),
      loadEarlierWrapUps(null, "c1", now),
      loadEarlierUnresolved("c1", now),
      supervisorMoneyFor("c1"),
      gamificationFor("c1"),
      privacyFor("c1"),
      tutorsOwnOnlyFor("c1"),
    ]);
    expect(prisma.center.findUnique).toHaveBeenCalledTimes(1);
  });

  it("gives the same values as before: timezone, close settings, money flag", async () => {
    expect(await centreTimezone("c1")).toBe("Australia/Perth");
    expect(await closeSettingsFor("c1")).toEqual({ reopenMinutes: 5, wrapUpDays: 3 });
    expect(await supervisorMoneyFor("c1")).toBe(true);
    expect((await loadTodaysSessions(null, "c1", now)).timeZone).toBe("Australia/Perth");
  });

  it("a different centre is its own read; a new render reads again", async () => {
    await Promise.all([centreTimezone("c1"), centreTimezone("c2")]);
    expect(prisma.center.findUnique).toHaveBeenCalledTimes(2);
    scope.maps.forEach((map) => map.clear());
    await centreTimezone("c1");
    expect(prisma.center.findUnique).toHaveBeenCalledTimes(3);
  });

  it("no centre (a super admin with no home centre): defaults, no read", async () => {
    expect(await centreTimezone(null)).toBe("Australia/Sydney");
    expect(await supervisorMoneyFor(undefined)).toBe(false);
    expect((await gamificationFor(null)).enabled).toBe(true);
    expect(prisma.center.findUnique).not.toHaveBeenCalled();
  });

  it("a missing centre or a bad zone falls back to the default", async () => {
    m(prisma.center.findUnique).mockResolvedValue({ timezone: "Mars/Olympus", settings: null });
    expect(await centreTimezone("c1")).toBe("Australia/Sydney");
    m(prisma.center.findUnique).mockResolvedValue(null);
    expect(await centreTimezone("gone")).toBe("Australia/Sydney");
    expect(await supervisorMoneyFor("gone")).toBe(false);
  });
});

describe("one 'me' read per render", () => {
  it("the shell, the student layout and Student Home share one User row", async () => {
    const [a, b] = await Promise.all([studentMe("u1"), studentMe("u1")]);
    expect(a).toBe(b);
    expect(prisma.user.findUnique).toHaveBeenCalledTimes(1);
  });
});
