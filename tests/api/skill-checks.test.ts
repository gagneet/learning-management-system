// Starting Point Checks and Listen-in Checks: marked on the server, saved per sitting, and a placement made only
// when asked, only for a student with none, and only inside the caller's centre.
import type { Mock } from "vitest";
import { POST } from "@/app/api/v1/skill-checks/route";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { gradeCheck, placementNote, startYear } from "@/lib/curriculum/check-results";
import { LISTEN_IN_CHECKS, LISTEN_IN_SECURE, listenInCheck, scoreListenIn } from "@/lib/curriculum/listen-in";
import { ALL_STEPS } from "@/lib/curriculum";
import { startingPointCheck } from "@/lib/curriculum/papers";
import { codeOf } from "@/lib/curriculum/skill-map";
import { isTutorsStudent } from "@/lib/tutor-student-access";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn() }));
vi.mock("@/lib/tutor-student-access", () => ({ isTutorsStudent: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const tx = {
    studentAgeAssessment: { findUnique: vi.fn(), upsert: vi.fn() },
    assessmentAge: { findFirst: vi.fn() },
    ageAssessmentHistory: { create: vi.fn() },
    skillCheckResult: { create: vi.fn() },
  };
  return { prisma: { ...tx, user: { findUnique: vi.fn() }, $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)) } };
});

const paper = startingPointCheck("MATHEMATICS", 4, "A");
const key = Object.fromEntries(paper.questions.map((q) => [q.id, q.correctAnswer]));

describe("Listen-in Checks", () => {
  it("each has a unique code, a real step and 12 to 26 distinct prompts", () => {
    const steps = new Set(ALL_STEPS.map(codeOf));
    expect(new Set(LISTEN_IN_CHECKS.map((c) => c.code)).size).toBe(LISTEN_IN_CHECKS.length);
    for (const c of LISTEN_IN_CHECKS) {
      expect(steps.has(c.stepCode), c.code).toBe(true);
      expect(ALL_STEPS.find((s) => codeOf(s) === c.stepCode)).toMatchObject({ subject: c.subject, year: c.year });
      expect(c.prompts.length, c.code).toBeGreaterThanOrEqual(12);
      expect(c.prompts.length, c.code).toBeLessThanOrEqual(26);
      expect(new Set(c.prompts).size, c.code).toBe(c.prompts.length);
      expect(c.instructions.length).toBeGreaterThan(20);
    }
    expect(listenInCheck("nope")).toBeUndefined();
  });

  it("counts only taps that are exactly true; missing taps are wrong, extra ones ignored", () => {
    const c = LISTEN_IN_CHECKS[0];
    const all = c.prompts.map(() => true);
    expect(scoreListenIn(c, all)).toMatchObject({ score: c.prompts.length, percent: 100, gaps: [] });
    expect(scoreListenIn(c, [...all, true, true]).score).toBe(c.prompts.length);
    expect(scoreListenIn(c, [])).toMatchObject({ score: 0, percent: 0, gaps: [c.stepCode] });
    expect(scoreListenIn(c, ["true", 1, null, true]).score).toBe(1);
  });

  it("calls the step a gap just under the secure mark and not at it", () => {
    const c = LISTEN_IN_CHECKS.find((x) => x.prompts.length === 20);
    if (!c) throw new Error("no 20-prompt check");
    const marks = (n: number) => c.prompts.map((_, i) => i < n);
    expect(scoreListenIn(c, marks(20 * LISTEN_IN_SECURE)).gaps).toEqual([]);
    expect(scoreListenIn(c, marks(20 * LISTEN_IN_SECURE - 1)).gaps).toEqual([c.stepCode]);
  });
});

describe("gradeCheck", () => {
  it("marks a full paper, drops answers to questions it doesn't have and cuts long values", () => {
    const g = gradeCheck({ kind: "STARTING_POINT", subject: "MATHEMATICS", year: 4, form: "A", answers: { ...key, q999: "x", q1: "9".repeat(500) } });
    if (typeof g === "string") throw new Error(g);
    expect(g.code).toBe("SPC-MA-4-A");
    expect(g.total).toBe(16);
    expect(g.score).toBe(15); // q1 was overwritten with junk
    expect(Object.keys(g.answers as object)).not.toContain("q999");
    expect((g.answers as Record<string, string>).q1).toHaveLength(200);
  });

  it("negative: refuses unknown kinds, subjects, years, forms, checks and answer shapes", () => {
    const ok = { kind: "STARTING_POINT", subject: "ENGLISH", year: 0, form: "B", answers: {} };
    for (const bad of [{ kind: "QUIZ" }, { subject: "SCIENCE" }, { year: 11 }, { year: -1 }, { year: 2.5 }, { year: "4" }, { form: "C" }, { answers: [] }, { answers: null }, { answers: "x" }])
      expect(typeof gradeCheck({ ...ok, ...bad }), JSON.stringify(bad)).toBe("string");
    expect(typeof gradeCheck({ kind: "LISTEN_IN", code: "LI-NOPE", answers: [] })).toBe("string");
    expect(typeof gradeCheck({ kind: "LISTEN_IN", code: "LI-EN-F-BLEND", answers: {} })).toBe("string");
    expect(typeof gradeCheck({})).toBe("string");
  });

  it("an empty paper is zero and starts below; Foundation never starts below Foundation", () => {
    const g = gradeCheck({ kind: "STARTING_POINT", subject: "ENGLISH", year: 0, form: "A", answers: {} });
    if (typeof g === "string") throw new Error(g);
    expect(g).toMatchObject({ score: 0, percent: 0, recommendation: "START_BELOW" });
    expect(startYear(g)).toBe(0);
    expect(startYear({ yearLevel: 6, recommendation: "START_BELOW" })).toBe(5);
    expect(startYear({ yearLevel: 6, recommendation: "START_HERE" })).toBe(6);
    expect(startYear({ yearLevel: 10, recommendation: "TRY_ABOVE" })).toBe(10);
  });

  it("marks a Listen-in Check and writes a note a tutor can read", () => {
    const g = gradeCheck({ kind: "LISTEN_IN", code: "LI-EN-F-BLEND", answers: [true, true, false] });
    if (typeof g === "string") throw new Error(g);
    expect(g).toMatchObject({ kind: "LISTEN_IN", subject: "ENGLISH", yearLevel: 0, score: 2, total: 15, recommendation: null, gaps: ["EN-PHON-FB"] });
    expect(placementNote({ code: "SPC-MA-4-A", score: 9, total: 16, percent: 56, gaps: ["MA-FRAC-4A"] }, 4)).toBe("Placed at Year 4 from SPC-MA-4-A: 9 of 16 (56%). Start with MA-FRAC-4A.");
  });
});

describe("POST /api/v1/skill-checks", () => {
  const tutor = { user: { id: "t1", name: "T", role: "TEACHER", centerId: "c1" } };
  const student = { id: "s1", role: "STUDENT", centerId: "c1" };
  const call = (body: unknown) => POST(new Request("http://localhost/api/v1/skill-checks", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }) as never);
  const good = { studentId: "s1", kind: "STARTING_POINT", subject: "MATHEMATICS", year: 4, form: "A", answers: key };

  beforeEach(() => {
    vi.clearAllMocks();
    (auth as Mock).mockResolvedValue(tutor);
    (prisma.user.findUnique as Mock).mockResolvedValue(student);
    (isTutorsStudent as Mock).mockResolvedValue(true);
    (prisma.skillCheckResult.create as Mock).mockResolvedValue({ id: "r1", createdAt: new Date() });
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValue(null);
    (prisma.assessmentAge.findFirst as Mock).mockResolvedValue({ id: "age-9" });
    (prisma.studentAgeAssessment.upsert as Mock).mockResolvedValue({ id: "p1" });
  });

  it("saves a marked result without the key in the response and without placing unless asked", async () => {
    const res = await call(good);
    expect(res.status).toBe(201);
    const raw = await res.text();
    expect(JSON.parse(raw).data).toMatchObject({ code: "SPC-MA-4-A", score: 16, total: 16, percent: 100, recommendation: "TRY_ABOVE", placed: false, alreadyPlaced: false });
    expect(raw).not.toContain("correctAnswer");
    expect(raw).not.toContain("explanation");
    expect(prisma.studentAgeAssessment.upsert).not.toHaveBeenCalled();
    const data = (prisma.skillCheckResult.create as Mock).mock.calls[0][0].data;
    expect(data).toMatchObject({ centreId: "c1", studentId: "s1", recordedById: "t1", kind: "STARTING_POINT", placementId: null });
  });

  it("places a student with no level at the recommended year, with a history row", async () => {
    const res = await call({ ...good, answers: {}, place: true });
    expect((await res.json()).data).toMatchObject({ placed: true, placedYear: 3, startYear: 3, recommendation: "START_BELOW" });
    expect((prisma.assessmentAge.findFirst as Mock).mock.calls[0][0].where).toMatchObject({ ageYear: 8, ageMonth: 1 });
    expect((prisma.studentAgeAssessment.upsert as Mock).mock.calls[0][0].create).toMatchObject({ studentId: "s1", subject: "MATHEMATICS", centreId: "c1", placementMethod: "DIAGNOSTIC_TEST" });
    expect((prisma.ageAssessmentHistory.create as Mock).mock.calls[0][0].data).toMatchObject({ changeType: "INITIAL_PLACEMENT", placementId: "p1", centreId: "c1" });
    expect((prisma.skillCheckResult.create as Mock).mock.calls[0][0].data.placementId).toBe("p1");
  });

  it("honours a tutor's chosen year, and refuses one off the scale", async () => {
    expect((await (await call({ ...good, place: true, placeYear: 5 })).json()).data.placedYear).toBe(5);
    for (const placeYear of [11, -1, 4.5, "4"]) expect((await call({ ...good, place: true, placeYear })).status).toBe(400);
  });

  it("edge: a student who already has a level keeps it; the result is still saved", async () => {
    (prisma.studentAgeAssessment.findUnique as Mock).mockResolvedValue({ id: "p0", status: "ACTIVE" });
    const res = await call({ ...good, place: true });
    expect((await res.json()).data).toMatchObject({ placed: false, alreadyPlaced: true });
    expect(prisma.studentAgeAssessment.upsert).not.toHaveBeenCalled();
    expect(prisma.skillCheckResult.create).toHaveBeenCalledTimes(1);
  });

  it("a Listen-in Check never places", async () => {
    const res = await call({ studentId: "s1", kind: "LISTEN_IN", code: "LI-EN-F-BLEND", answers: [true], place: true });
    expect((await res.json()).data).toMatchObject({ code: "LI-EN-F-BLEND", score: 1, total: 15, placed: false, alreadyPlaced: false });
    expect(prisma.studentAgeAssessment.upsert).not.toHaveBeenCalled();
  });

  it("negative: signed out, students and parents, another centre's student, a tutor's non-student, a centreId in the body", async () => {
    (auth as Mock).mockResolvedValueOnce(null);
    expect((await call(good)).status).toBe(401);
    for (const role of ["STUDENT", "PARENT", "FINANCE_ADMIN"]) {
      (auth as Mock).mockResolvedValueOnce({ user: { id: "x", role, centerId: "c1" } });
      expect((await call(good)).status, role).toBe(403);
    }
    (prisma.user.findUnique as Mock).mockResolvedValueOnce({ ...student, centerId: "c2" });
    expect((await call(good)).status).toBe(404);
    (isTutorsStudent as Mock).mockResolvedValueOnce(false);
    expect((await call(good)).status).toBe(404);
    expect((await call({ ...good, centreId: "c2" })).status).toBe(400);
    expect((await call({ ...good, centerId: "c2" })).status).toBe(400);
    (prisma.user.findUnique as Mock).mockResolvedValueOnce({ id: "t2", role: "TEACHER", centerId: "c1" });
    expect((await call(good)).status).toBe(404);
    expect(prisma.skillCheckResult.create).not.toHaveBeenCalled();
  });

  it("negative: bad bodies are 400 and save nothing", async () => {
    for (const body of ["not json", "[]", "null", { ...good, studentId: "" }, { ...good, year: 44 }, { ...good, kind: "X" }, { ...good, answers: [] }]) {
      expect((await call(body)).status, JSON.stringify(body)).toBe(400);
    }
    expect(prisma.skillCheckResult.create).not.toHaveBeenCalled();
  });

  it("a supervisor needs no tutor link, and a super admin can record for any centre", async () => {
    (auth as Mock).mockResolvedValueOnce({ user: { id: "sup", name: "S", role: "CENTER_SUPERVISOR", centerId: "c1" } });
    expect((await call(good)).status).toBe(201);
    expect(isTutorsStudent).not.toHaveBeenCalled();
    (auth as Mock).mockResolvedValueOnce({ user: { id: "root", name: "R", role: "SUPER_ADMIN", centerId: null } });
    (prisma.user.findUnique as Mock).mockResolvedValueOnce({ ...student, centerId: "c9" });
    expect((await call(good)).status).toBe(201);
    expect((prisma.skillCheckResult.create as Mock).mock.calls.at(-1)?.[0].data.centreId).toBe("c9");
  });
});
