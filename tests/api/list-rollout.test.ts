// @featuretrace:list-toolkit — UX-7a where-builders: scope can't be widened by ?q=, filters whitelist, overdue rule.
// Layer: test
// Related: lib/list-specs.ts, app/admin/users/page.tsx, app/dashboard/tutor/catchups/page.tsx
import { parseListParams } from "@/lib/list-params";
import { ADMIN_USERS_SPEC, TUTOR_CATCHUPS_SPEC, adminUsersWhere, tutorCatchupsWhere } from "@/lib/list-specs";

const now = new Date("2026-12-01T00:00:00Z");

describe("adminUsersWhere", () => {
  const admin = { role: "CENTER_ADMIN", centerId: "c1" };
  it("negative: a centre admin stays in their centre whatever q says", () => {
    const w = adminUsersWhere(admin, parseListParams({ q: "x", centerId: "c2" }, ADMIN_USERS_SPEC));
    expect(w.centerId).toBe("c1");
  });
  it("negative: an unknown role filter is ignored", () => {
    expect(adminUsersWhere(admin, parseListParams({ role: "GOD" }, ADMIN_USERS_SPEC)).role).toBeUndefined();
  });
  it("positive: q searches name or email, escaped; role filters", () => {
    const w = adminUsersWhere(admin, parseListParams({ q: "50%", role: "TEACHER" }, ADMIN_USERS_SPEC));
    expect(w.role).toBe("TEACHER");
    expect(JSON.stringify(w.OR)).toContain("50\\\\%");
  });
  it("edge: SUPER_ADMIN sees every centre", () => {
    expect(adminUsersWhere({ role: "SUPER_ADMIN", centerId: "c1" }, parseListParams({}, ADMIN_USERS_SPEC)).centerId).toBeUndefined();
  });
});

describe("tutorCatchupsWhere", () => {
  const w = (sp: Record<string, string>) => tutorCatchupsWhere("t1", parseListParams(sp, TUTOR_CATCHUPS_SPEC), now);
  it("negative: always this tutor's sessions only", () => {
    expect(w({ q: "a" }).session).toEqual({ tutorId: "t1" });
  });
  it("positive: open = not completed", () => {
    expect(w({ status: "open" }).status).toEqual({ not: "COMPLETED" });
  });
  it("positive: overdue = not completed and (marked OVERDUE or past due)", () => {
    const o = w({ status: "overdue" });
    expect(o.status).toEqual({ not: "COMPLETED" });
    expect(o.OR).toEqual([{ status: "OVERDUE" }, { dueDate: { lt: now } }]);
  });
  it("edge: no status → all; junk status → all", () => {
    expect(w({}).status).toBeUndefined();
    expect(w({ status: "nope" }).status).toBeUndefined();
  });
  it("q searches student name and session title", () => {
    expect(JSON.stringify(w({ q: "Sam" }).AND)).toContain("Sam");
  });
});
