// Admin editing of Skill Map steps: only the platform admin, only wording, codes and the on/off switch, and only
// real curriculum codes for the step's own year and subject.
import type { Mock } from "vitest";
import { PATCH } from "@/app/api/v1/skill-steps/[code]/route";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { ALL_STEPS } from "@/lib/curriculum";
import { codeOf } from "@/lib/curriculum/skill-map";
import { applyOverride, validateStepEdit } from "@/lib/curriculum/step-store";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const tx = { skillStep: { update: vi.fn(), findUnique: vi.fn(), findMany: vi.fn() }, ageAssessmentLesson: { updateMany: vi.fn() } };
  return { prisma: { ...tx, $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)) } };
});

const step = ALL_STEPS.find((s) => codeOf(s) === "MA-FRAC-4A");
if (!step) throw new Error("fixture step missing");

describe("validateStepEdit", () => {
  it("accepts wording, the switch and codes for the step's own year, trimmed and de-duplicated", () => {
    expect(validateStepEdit(step, { title: "  Equal fractions  ", isActive: false })).toEqual({ title: "Equal fractions", isActive: false });
    expect(validateStepEdit(step, { curriculumCodes: ["ac9m4n03", "AC9M4N03", " AC9M4N04 "] })).toEqual({ curriculumCodes: ["AC9M4N03", "AC9M4N04"] });
    expect(validateStepEdit(step, { goal: "Find equal fractions" })).toEqual({ goal: "Find equal fractions" });
  });

  it("negative: refuses codes that are made up, v8.4, another year's or another subject's", () => {
    for (const curriculumCodes of [["AC9M4N99"], ["ACMNA077"], ["AC9M5N03"], ["AC9E4LA02"], [], [""], [42], "AC9M4N03", ["AC9M4N03", "AC9M4N04", "AC9M4N05", "AC9M4N06", "AC9M4N07", "AC9M4N08", "AC9M4N09"]])
      expect(typeof validateStepEdit(step, { curriculumCodes }), JSON.stringify(curriculumCodes)).toBe("string");
  });

  it("negative: refuses empty or oversized wording, wrong types, unknown-only fields and non-objects", () => {
    for (const body of [{ title: "" }, { title: "ab" }, { title: "x".repeat(121) }, { goal: 5 }, { goal: "y".repeat(301) }, { isActive: "yes" }, {}, { code: "MA-X", year: 9 }, null, [], "x"])
      expect(typeof validateStepEdit(step, body), JSON.stringify(body)).toBe("string");
  });

  it("ignores fields it does not edit when a real one is present", () => {
    expect(validateStepEdit(step, { title: "Equal fractions", code: "MA-HACK", year: 9, topic: "X" })).toEqual({ title: "Equal fractions" });
  });

  it("applies stored wording over code, and falls back to code", () => {
    expect(applyOverride(step, undefined)).toMatchObject({ title: step.title, isActive: true });
    expect(applyOverride(step, { title: "T", goal: "G", codes: [], isActive: false })).toMatchObject({ title: "T", goal: "G", codes: step.codes, isActive: false });
    expect(applyOverride(step, { title: "T", goal: "G", codes: ["AC9M4N04"], isActive: true }).items(0)).toHaveLength(4);
  });
});

describe("PATCH /api/v1/skill-steps/[code]", () => {
  const call = (body: unknown, code = "MA-FRAC-4A") =>
    PATCH(new Request(`http://localhost/api/v1/skill-steps/${code}`, { method: "PATCH", body: JSON.stringify(body) }) as never, { params: Promise.resolve({ code }) });
  const stored = { id: "st1", title: step.title, goal: step.goal, curriculumCodes: step.codes, isActive: true };

  beforeEach(() => {
    vi.clearAllMocks();
    (auth as Mock).mockResolvedValue({ user: { id: "root", name: "Root", role: "SUPER_ADMIN", centerId: null } });
    (prisma.skillStep.findUnique as Mock).mockResolvedValue(stored);
    (prisma.skillStep.update as Mock).mockImplementation(({ data }: { data: object }) => ({ ...stored, ...data }));
  });

  it("saves the edit, renames the platform lesson only, and writes an audit row", async () => {
    const res = await call({ title: "Equal fractions", isActive: false });
    expect(res.status).toBe(200);
    expect((await res.json()).data).toMatchObject({ code: "MA-FRAC-4A", title: "Equal fractions", isActive: false });
    const lessons = (prisma.ageAssessmentLesson.updateMany as Mock).mock.calls[0][0];
    expect(lessons.where).toEqual({ skillStepId: "st1", centreId: null });
    expect(lessons.data).toMatchObject({ title: "Year 4 — Equal fractions", isActive: false });
    expect((auditUpdate as Mock).mock.calls[0].slice(3, 8)).toEqual(["SkillStep", "st1", stored, { ...stored, title: "Equal fractions", isActive: false }, "PLATFORM"]);
  });

  it("negative: signed out is 401; every other role, centre admins included, is 403", async () => {
    (auth as Mock).mockResolvedValueOnce(null);
    expect((await call({ title: "Equal fractions" })).status).toBe(401);
    for (const role of ["CENTER_ADMIN", "CENTER_SUPERVISOR", "TEACHER", "ASSESSOR", "FINANCE_ADMIN", "PARENT", "STUDENT"]) {
      (auth as Mock).mockResolvedValueOnce({ user: { id: "x", role, centerId: "c1" } });
      expect((await call({ title: "Equal fractions" })).status, role).toBe(403);
    }
    expect(prisma.skillStep.update).not.toHaveBeenCalled();
  });

  it("writes to the lesson only what the edit changed, and nothing for a goal-only edit", async () => {
    await call({ title: "Equal fractions" });
    expect((prisma.ageAssessmentLesson.updateMany as Mock).mock.calls[0][0].data).toEqual({ title: "Year 4 — Equal fractions" });
    await call({ curriculumCodes: ["AC9M4N04"] });
    expect((prisma.ageAssessmentLesson.updateMany as Mock).mock.calls[1][0].data).toEqual({ curriculumCode: "AC9M4N04" });
    await call({ goal: "Find equal fractions" });
    expect(prisma.ageAssessmentLesson.updateMany).toHaveBeenCalledTimes(2);
  });

  it("negative: a code list with a blank or a non-string in it is refused whole, never trimmed down", async () => {
    for (const curriculumCodes of [["AC9M4N03", 42], ["AC9M4N03", ""], ["AC9M4N03", "  "], [null]]) expect((await call({ curriculumCodes })).status, JSON.stringify(curriculumCodes)).toBe(400);
    expect(prisma.skillStep.update).not.toHaveBeenCalled();
  });

  it("negative: unknown step 404, bad edit 400, unseeded step 409; nothing saved", async () => {
    expect((await call({ title: "Equal fractions" }, "MA-NOPE-9Z")).status).toBe(404);
    expect((await call({ curriculumCodes: ["AC9M9N01"] })).status).toBe(400);
    (prisma.skillStep.findUnique as Mock).mockResolvedValueOnce(null);
    expect((await call({ title: "Equal fractions" })).status).toBe(409);
    expect(prisma.skillStep.update).not.toHaveBeenCalled();
    expect(auditUpdate).not.toHaveBeenCalled();
  });
});
