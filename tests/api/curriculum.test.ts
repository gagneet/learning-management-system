import {
  canEditCurriculumRow,
  curriculumOwnerFor,
  resolveLessons,
  resolvePromotionTests,
  visibleCurriculum,
} from "@/lib/academic/curriculum";

const lesson = (id: string, lessonNumber: number, centreId: string | null) => ({
  id,
  assessmentAgeId: "age8",
  subject: "ENGLISH",
  lessonNumber,
  centreId,
});
const actor = (role: string, centerId: string | null = "c1") => ({ user: { role, centerId } });

describe("lib/academic/curriculum", () => {
  it("scopes visibility to platform rows plus the caller's centre", () => {
    expect(visibleCurriculum("c1")).toEqual({ OR: [{ centreId: null }, { centreId: "c1" }] });
    expect(visibleCurriculum(null)).toEqual({ centreId: null });
  });

  it("prefers the centre lesson per key regardless of row order, keeping caller order", () => {
    const rows = [lesson("p1", 1, null), lesson("p2", 2, null), lesson("c1-1", 1, "c1")];
    expect(resolveLessons(rows).map((r) => r.id)).toEqual(["p2", "c1-1"]);
    const reversed = [lesson("c1-1", 1, "c1"), lesson("p1", 1, null)];
    expect(resolveLessons(reversed).map((r) => r.id)).toEqual(["c1-1"]);
  });

  it("keys tests by level+subject only", () => {
    const tests = [
      { id: "pE", assessmentAgeId: "age8", subject: "ENGLISH", centreId: null },
      { id: "pM", assessmentAgeId: "age8", subject: "MATHEMATICS", centreId: null },
      { id: "cE", assessmentAgeId: "age8", subject: "ENGLISH", centreId: "c1" },
    ];
    expect(resolvePromotionTests(tests).map((t) => t.id)).toEqual(["pM", "cE"]);
  });

  it("lets SUPER_ADMIN edit anything and centre staff only their own centre rows", () => {
    expect(canEditCurriculumRow(actor("SUPER_ADMIN", null), null, "lesson")).toBe(true);
    expect(canEditCurriculumRow(actor("CENTER_ADMIN"), "c1", "lesson")).toBe(true);
    expect(canEditCurriculumRow(actor("CENTER_ADMIN"), null, "lesson")).toBe(false); // platform row
    expect(canEditCurriculumRow(actor("CENTER_ADMIN"), "c2", "lesson")).toBe(false); // other centre
    expect(canEditCurriculumRow(actor("CENTER_SUPERVISOR"), "c1", "test")).toBe(true);
    expect(canEditCurriculumRow(actor("STUDENT"), "c1", "lesson")).toBe(false);
    expect(canEditCurriculumRow(actor("PARENT"), "c1", "test")).toBe(false);
  });

  it("derives the owner of new rows from the session, not the request, except for SUPER_ADMIN", () => {
    expect(curriculumOwnerFor(actor("SUPER_ADMIN", null))).toBeNull();
    expect(curriculumOwnerFor(actor("SUPER_ADMIN", null), "c9")).toBe("c9");
    expect(curriculumOwnerFor(actor("CENTER_ADMIN"), "c9")).toBe("c1");
  });
});
