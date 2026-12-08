// @featuretrace:mastery-rules — WF-3g (decision 3): pass mark and time factor, organisation band → centre value → per-student value.
// Layer: test
// Data flow: tests → lib/tutoring/mastery-rules.ts, the three mastery-rules routes, suggestOutcome (global + centre-scoped)
// Related: lib/tutoring/mastery-rules.ts
//          lib/tutoring/mastery-rules-db.ts
//          app/api/academic/platform-settings/mastery-rules/route.ts
//          app/api/academic/centre-settings/mastery-rules/route.ts
//          app/api/academic/students/[studentId]/mastery-rules/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { isTutorsStudent } from "@/lib/tutor-student-access";
import {
  centreBand,
  centreRules,
  DEFAULT_ORG_RULES,
  DEFAULT_RULES,
  parseOrgInput,
  parseOverrideInput,
  readOrgRules,
  readOverride,
  studentBand,
  studentRules,
} from "@/lib/tutoring/mastery-rules";
import { masteryRulesFor } from "@/lib/tutoring/mastery-rules-db";
import { suggestOutcome, type WrapUpItem } from "@/lib/tutoring/wrap-up";
import { GET as getOrg, PUT as putOrg } from "@/app/api/academic/platform-settings/mastery-rules/route";
import { PUT as putCentre } from "@/app/api/academic/centre-settings/mastery-rules/route";
import { GET as getStudent, PUT as putStudent } from "@/app/api/academic/students/[studentId]/mastery-rules/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));
vi.mock("@/lib/tutor-student-access", () => ({ isTutorsStudent: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    platformSetting: { findUnique: vi.fn(), upsert: vi.fn() },
    center: { findUnique: vi.fn(), update: vi.fn() },
    user: { findUnique: vi.fn() },
    academicProfile: { findUnique: vi.fn(), findMany: vi.fn(), upsert: vi.fn() },
  },
}));

const db = prisma as unknown as {
  platformSetting: Record<"findUnique" | "upsert", Mock>;
  center: Record<"findUnique" | "update", Mock>;
  user: Record<"findUnique", Mock>;
  academicProfile: Record<"findUnique" | "findMany" | "upsert", Mock>;
};
const as = (role: string, centerId = "c1") => (auth as Mock).mockResolvedValue({ user: { id: "u1", role, centerId, name: "U" } });
const put = (url: string, body: unknown) => new NextRequest(url, { method: "PUT", body: JSON.stringify(body) });
const ORG = "http://x/api/academic/platform-settings/mastery-rules";
const CENTRE = "http://x/api/academic/centre-settings/mastery-rules";
const STUDENT = "http://x/api/academic/students/s1/mastery-rules";
const params = { params: Promise.resolve({ studentId: "s1" }) };

beforeEach(() => {
  vi.clearAllMocks();
  db.platformSetting.findUnique.mockResolvedValue(null);
  db.center.findUnique.mockResolvedValue({ settings: { other: 1 } });
  db.user.findUnique.mockResolvedValue({ role: "STUDENT", centerId: "c1" });
  db.academicProfile.findUnique.mockResolvedValue(null);
  db.academicProfile.findMany.mockResolvedValue([]);
  (isTutorsStudent as Mock).mockResolvedValue(true);
});

describe("bands and effective values", () => {
  it("defaults: 80 % and 1.5×, organisation maximum 100 % and 2×", () => {
    expect(DEFAULT_RULES).toEqual({ passMark: 80, timeFactor: 1.5 });
    expect(DEFAULT_ORG_RULES).toEqual({ passMark: { min: 80, max: 100 }, timeFactor: { min: 1.5, max: 2 } });
    expect(readOrgRules(null)).toEqual(DEFAULT_ORG_RULES);
    expect(centreRules(DEFAULT_ORG_RULES, {})).toEqual(DEFAULT_RULES);
    expect(studentRules(DEFAULT_ORG_RULES, DEFAULT_RULES, {})).toEqual(DEFAULT_RULES);
  });

  it("a centre may go 20 % below the organisation minimum, up to its maximum", () => {
    expect(centreBand(DEFAULT_ORG_RULES)).toEqual({ passMark: { min: 64, max: 100 }, timeFactor: { min: 1.2, max: 2 } });
    expect(centreRules(DEFAULT_ORG_RULES, { passMark: 70, timeFactor: 2 })).toEqual({ passMark: 70, timeFactor: 2 });
  });

  it("a tutor may go 50 % either side of the centre's value, never above the organisation maximum; bounds round inwards", () => {
    expect(studentBand(DEFAULT_ORG_RULES, { passMark: 80, timeFactor: 1.5 })).toEqual({
      passMark: { min: 40, max: 100 },
      timeFactor: { min: 0.8, max: 2 }, // 0.75 rounds up to 0.8
    });
    expect(studentBand(DEFAULT_ORG_RULES, { passMark: 65, timeFactor: 1.2 })).toEqual({
      passMark: { min: 33, max: 97 }, // 32.5 rounds up, 97.5 down
      timeFactor: { min: 0.6, max: 1.8 },
    });
    expect(studentRules(DEFAULT_ORG_RULES, DEFAULT_RULES, { passMark: 40 })).toEqual({ passMark: 40, timeFactor: 1.5 });
  });

  it("values saved before the band was tightened are clamped into it; junk falls back to the level above", () => {
    const tight = { passMark: { min: 90, max: 95 }, timeFactor: { min: 1.5, max: 1.5 } };
    expect(centreRules(tight, { passMark: 60, timeFactor: 3 })).toEqual({ passMark: 72, timeFactor: 1.5 });
    expect(readOverride({ passMark: "80", timeFactor: null })).toEqual({});
    expect(readOverride([1, 2])).toEqual({});
    expect(readOrgRules({ passMark: { min: 90, max: 80 } })).toEqual(DEFAULT_ORG_RULES);
  });

  it("parses input: refuses values outside the band, blank resets", () => {
    expect(parseOrgInput({ passMark: { min: 90, max: 80 }, timeFactor: { min: 1.5, max: 2 } }).ok).toBe(false);
    expect(parseOrgInput({ passMark: { min: 70, max: 100 }, timeFactor: { min: 1, max: 3 } })).toEqual({
      ok: true,
      value: { passMark: { min: 70, max: 100 }, timeFactor: { min: 1, max: 3 } },
    });
    const band = centreBand(DEFAULT_ORG_RULES);
    expect(parseOverrideInput({ passMark: 63 }, band).ok).toBe(false);
    expect(parseOverrideInput({ timeFactor: 2.1 }, band).ok).toBe(false);
    expect(parseOverrideInput({ passMark: 64.5 }, band).ok).toBe(false); // whole percentages only
    expect(parseOverrideInput({ passMark: null, timeFactor: 1.25 }, band).ok).toBe(false); // steps of 0.1
    expect(parseOverrideInput({ passMark: null, timeFactor: 1.3 }, band)).toEqual({ ok: true, value: { timeFactor: 1.3 } });
  });
});

describe("masteryRulesFor", () => {
  it("each student gets their own value, else the centre's", async () => {
    db.center.findUnique.mockResolvedValue({ settings: { masteryRules: { passMark: 70 } } });
    db.academicProfile.findMany.mockResolvedValue([{ userId: "s2", masteryRules: { timeFactor: 2 } }]);
    const rules = await masteryRulesFor("c1", ["s1", "s2"]);
    expect(rules.get("s1")).toEqual({ passMark: 70, timeFactor: 1.5 });
    expect(rules.get("s2")).toEqual({ passMark: 70, timeFactor: 2 });
  });
});

describe("suggestOutcome with a student's rules", () => {
  const at = (m: number) => new Date(Date.UTC(2026, 11, 8, 4, m));
  const item: WrapUpItem = {
    id: "i1", kind: "COMPUTER", status: "DONE", title: "Ex", plannedMinutes: 20, startedAt: at(0), completedAt: at(35),
    exerciseId: "x1", ageLessonId: "l1", ageLesson: { title: "L", lessonNumber: 1 }, unmarkedPaper: 0,
  };
  const graded = (score: number) => ({ exerciseId: "x1", score, maxScore: 10, status: "GRADED" as const, submittedAt: at(35) });
  it("35 minutes on a 20 minute item: over 1.5×, within 2×; 70 % passes a 70 % mark", () => {
    expect(suggestOutcome({ attended: true, items: [item], attempts: [graded(9)] })).toBe("REPEAT");
    expect(suggestOutcome({ attended: true, items: [item], attempts: [graded(9)], rules: { passMark: 80, timeFactor: 2 } })).toBe("ADVANCE");
    expect(suggestOutcome({ attended: true, items: [item], attempts: [graded(7)], rules: { passMark: 70, timeFactor: 2 } })).toBe("ADVANCE");
    expect(suggestOutcome({ attended: true, items: [item], attempts: [graded(7)], rules: { passMark: 80, timeFactor: 2 } })).toBe("REPEAT");
  });
});

describe("organisation route", () => {
  it("super admin only", async () => {
    as("CENTER_ADMIN");
    expect((await getOrg()).status).toBe(403);
    expect((await putOrg(put(ORG, DEFAULT_ORG_RULES))).status).toBe(403);
  });
  it("saves and audits", async () => {
    as("SUPER_ADMIN");
    const value = { passMark: { min: 85, max: 100 }, timeFactor: { min: 1.5, max: 2 } };
    expect((await putOrg(put(ORG, value))).status).toBe(200);
    expect(db.platformSetting.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { key: "masteryRules" }, update: { value } }));
    expect(auditUpdate).toHaveBeenCalled();
    expect((await putOrg(put(ORG, { passMark: { min: 5, max: 100 } }))).status).toBe(400);
  });
});

describe("centre route", () => {
  it("needs the session-close permission", async () => {
    as("TEACHER");
    expect((await putCentre(put(CENTRE, { passMark: 70 }))).status).toBe(403);
  });
  it("saves inside the band and keeps other settings; refuses outside it", async () => {
    as("CENTER_SUPERVISOR");
    const res = await putCentre(put(CENTRE, { passMark: 70, timeFactor: null }));
    expect(res.status).toBe(200);
    expect(db.center.update).toHaveBeenCalledWith({ where: { id: "c1" }, data: { settings: { other: 1, masteryRules: { passMark: 70 } } } });
    expect((await res.json()).rules).toEqual({ passMark: 70, timeFactor: 1.5 });
    expect(auditUpdate).toHaveBeenCalled();
    expect((await putCentre(put(CENTRE, { passMark: 60 }))).status).toBe(400);
  });
  it("refuses a centreId in the body", async () => {
    as("CENTER_ADMIN");
    expect((await putCentre(put(CENTRE, { centreId: "c2", passMark: 70 }))).status).toBe(403);
  });
});

describe("student route", () => {
  it("parents and students may not; a tutor only for their own student; another centre's student is not found", async () => {
    as("PARENT");
    expect((await putStudent(put(STUDENT, { passMark: 50 }), params)).status).toBe(403);
    as("TEACHER");
    (isTutorsStudent as Mock).mockResolvedValue(false);
    expect((await putStudent(put(STUDENT, { passMark: 50 }), params)).status).toBe(403);
    as("CENTER_ADMIN");
    db.user.findUnique.mockResolvedValue({ role: "STUDENT", centerId: "c2" });
    expect((await getStudent(new NextRequest(STUDENT), params)).status).toBe(404);
  });
  it("the tutor saves a value inside ±50 % of the centre's; outside is refused; blank resets", async () => {
    as("TEACHER");
    const res = await putStudent(put(STUDENT, { passMark: 40, timeFactor: 2 }), params);
    expect(res.status).toBe(200);
    expect(db.academicProfile.upsert).toHaveBeenCalledWith({
      where: { userId: "s1" },
      create: { userId: "s1", masteryRules: { passMark: 40, timeFactor: 2 } },
      update: { masteryRules: { passMark: 40, timeFactor: 2 } },
    });
    expect(auditUpdate).toHaveBeenCalled();
    expect((await putStudent(put(STUDENT, { passMark: 39 }), params)).status).toBe(400);
    expect((await putStudent(put(STUDENT, { timeFactor: 2.5 }), params)).status).toBe(400);
    const reset = await putStudent(put(STUDENT, { passMark: null, timeFactor: null }), params);
    expect((await reset.json()).rules).toEqual(DEFAULT_RULES);
  });
});

describe("studentBand never inverts", () => {
  it("min ≤ the centre's value ≤ max for every centre value the centre band allows", () => {
    for (const org of [DEFAULT_ORG_RULES, { passMark: { min: 80, max: 90 }, timeFactor: { min: 1, max: 1.2 } }]) {
      const cb = centreBand(org);
      for (let p = cb.passMark.min; p <= cb.passMark.max; p += 1) {
        for (let t = Math.round(cb.timeFactor.min * 10); t <= Math.round(cb.timeFactor.max * 10); t += 1) {
          const centre = { passMark: p, timeFactor: t / 10 };
          const b = studentBand(org, centre);
          expect(b.passMark.min).toBeLessThanOrEqual(p);
          expect(b.passMark.max).toBeGreaterThanOrEqual(p);
          expect(b.timeFactor.min).toBeLessThanOrEqual(centre.timeFactor);
          expect(b.timeFactor.max).toBeGreaterThanOrEqual(centre.timeFactor);
        }
      }
    }
  });
});
