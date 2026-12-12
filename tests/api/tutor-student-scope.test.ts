// @featuretrace:tutor-student-scope — AUD-logic-3: tutors read every student in the centre unless the centre switches on
// "own students only"; leaders, the assessor and super admin are never narrowed; only centre admins and supervisors toggle it.
// Layer: test
// Data flow: tests → studentReadWhere / canReadStudent · PUT tutor-student-scope · GET homework / student-goals / tutor-notes (centre-scoped)
// Related: lib/tutor-student-access.ts, app/api/academic/centre-settings/tutor-student-scope/route.ts
import type { Mock } from "vitest";
import type { Session } from "next-auth";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth as authFn } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { canReadStudent, parseTutorsOwnOnlyInput, readTutorsOwnOnly, studentReadWhere } from "@/lib/tutor-student-access";
import { tutorStudentWhere } from "@/lib/tutor-students";
import { GET as getScope, PUT as putScope } from "@/app/api/academic/centre-settings/tutor-student-scope/route";
import { GET as listHomework } from "@/app/api/v1/homework/route";
import { GET as listGoals } from "@/app/api/v1/student-goals/route";
import { GET as readNote } from "@/app/api/v1/tutor-notes/[id]/route";
import { GET as readTraits } from "@/app/api/v1/student-traits/route";
import { GET as listRedemptions } from "@/app/api/v1/award-redemptions/route";
import { GET as readRedemption, PATCH as decideRedemption } from "@/app/api/v1/award-redemptions/[id]/route";
import { redemptionWhere } from "@/lib/rewards/redemptions";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    center: { findUnique: vi.fn(), update: vi.fn() },
    user: { count: vi.fn(), findUnique: vi.fn(), findMany: vi.fn() },
    homeworkAssignment: { findMany: vi.fn(), count: vi.fn() },
    studentGoal: { findMany: vi.fn(), count: vi.fn() },
    tutorNote: { findUnique: vi.fn() },
    studentStrengthWeakness: { findMany: vi.fn() },
    awardRedemption: { findMany: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));

const m = <T>(fn: T) => fn as unknown as Mock;
const user = (role: string, centerId = "c1", id = "t1") => ({ id, role, centerId });
const as = (role: string, centerId = "c1") => m(authFn).mockResolvedValue({ user: { ...user(role, centerId), name: "U" } } as unknown as Session);
const switchOn = (on: boolean) => m(prisma.center.findUnique).mockResolvedValue({ settings: on ? { tutorsSeeOwnStudentsOnly: true } : {} });
const get = (url: string) => new NextRequest(`http://x${url}`);

beforeEach(() => {
  vi.clearAllMocks();
  switchOn(false);
});

describe("readTutorsOwnOnly / parseTutorsOwnOnlyInput", () => {
  it("off by default and for anything that isn't exactly true", () => {
    expect(readTutorsOwnOnly(null)).toBe(false);
    expect(readTutorsOwnOnly({})).toBe(false);
    expect(readTutorsOwnOnly({ tutorsSeeOwnStudentsOnly: "true" })).toBe(false);
    expect(readTutorsOwnOnly({ tutorsSeeOwnStudentsOnly: true })).toBe(true);
  });
  it("parses only a boolean", () => {
    expect(parseTutorsOwnOnlyInput({ tutorsSeeOwnStudentsOnly: false })).toEqual({ ok: true, value: false });
    expect(parseTutorsOwnOnlyInput({ tutorsSeeOwnStudentsOnly: 1 }).ok).toBe(false);
    expect(parseTutorsOwnOnlyInput(null).ok).toBe(false);
  });
});

describe("studentReadWhere", () => {
  it("switch off: a tutor reads every student in their centre", async () => {
    expect(await studentReadWhere(user("TEACHER"))).toEqual({ role: "STUDENT", centerId: "c1" });
  });
  it("switch on: a tutor reads only their own students (the My Students rule)", async () => {
    switchOn(true);
    expect(await studentReadWhere(user("TEACHER"))).toEqual(tutorStudentWhere("t1", "c1"));
  });
  it("neg: a tutor whose only session with the student was cancelled doesn't count them as theirs; a cover tutor booked into one session does", async () => {
    switchOn(true);
    const where = await studentReadWhere(user("TEACHER"));
    expect(JSON.stringify(where)).toContain('"status":{"not":"CANCELLED"}');
    expect(JSON.stringify(where)).toContain('"tutorId":"t1"');
  });
  it("leaders and the assessor stay centre-wide whatever the switch; no settings lookup", async () => {
    switchOn(true);
    for (const role of ["CENTER_ADMIN", "CENTER_SUPERVISOR", "ASSESSOR"]) {
      expect(await studentReadWhere(user(role)), role).toEqual({ role: "STUDENT", centerId: "c1" });
    }
    expect(prisma.center.findUnique).not.toHaveBeenCalled();
  });
  it("super admin: every student; a student: themselves; a parent: their children (in their centre); no centre: nobody", async () => {
    expect(await studentReadWhere(user("SUPER_ADMIN"))).toEqual({ role: "STUDENT" });
    expect(await studentReadWhere(user("STUDENT"))).toEqual({ role: "STUDENT", id: "t1", centerId: "c1" });
    expect(await studentReadWhere(user("PARENT"))).toEqual({ role: "STUDENT", parentId: "t1", centerId: "c1" });
    expect(await studentReadWhere({ id: "t1", role: "TEACHER", centerId: "" })).toEqual({ id: { in: [] } });
  });
  it("canReadStudent counts that filter for one student", async () => {
    switchOn(true);
    m(prisma.user.count).mockResolvedValue(0);
    expect(await canReadStudent(user("TEACHER"), "s9")).toBe(false);
    expect(m(prisma.user.count).mock.calls[0][0]).toEqual({ where: { AND: [tutorStudentWhere("t1", "c1"), { id: "s9" }] } });
  });
});

describe("/api/academic/centre-settings/tutor-student-scope", () => {
  const put = (body: unknown, q = "") =>
    putScope(new NextRequest(`http://x/api${q}`, { method: "PUT", body: JSON.stringify(body), headers: { "x-real-ip": "203.0.113.9" } }));
  it("neg: a tutor, an assessor or a parent can't read or change it", async () => {
    for (const role of ["TEACHER", "ASSESSOR", "PARENT", "FINANCE_ADMIN"]) {
      as(role);
      expect((await put({ tutorsSeeOwnStudentsOnly: true })).status, role).toBe(403);
      expect((await getScope()).status, role).toBe(403);
    }
    expect(prisma.center.update).not.toHaveBeenCalled();
  });
  it("pos: a supervisor and a centre admin switch it, keeping other settings, audited with the client IP", async () => {
    for (const role of ["CENTER_SUPERVISOR", "CENTER_ADMIN"]) {
      vi.clearAllMocks();
      m(prisma.center.findUnique).mockResolvedValue({ settings: { supervisorCanSeeMoney: true } });
      as(role);
      const res = await put({ tutorsSeeOwnStudentsOnly: true });
      expect(res.status, role).toBe(200);
      expect(prisma.center.update).toHaveBeenCalledWith({ where: { id: "c1" }, data: { settings: { supervisorCanSeeMoney: true, tutorsSeeOwnStudentsOnly: true } } });
      expect(auditUpdate).toHaveBeenCalledWith("t1", "U", role, "CenterSettings", "c1", { tutorsSeeOwnStudentsOnly: false }, { tutorsSeeOwnStudentsOnly: true }, "c1", "203.0.113.9");
    }
  });
  it("edge: another centre is impossible (centreId in the body refused, ?centreId ignored for non-super-admins)", async () => {
    as("CENTER_SUPERVISOR");
    expect((await put({ tutorsSeeOwnStudentsOnly: true, centreId: "c2" })).status).toBe(403);
    expect(prisma.center.update).not.toHaveBeenCalled();
    as("CENTER_SUPERVISOR");
    expect((await put({ tutorsSeeOwnStudentsOnly: true }, "?centreId=c2")).status).toBe(200);
    expect(m(prisma.center.update).mock.calls[0][0].where).toEqual({ id: "c1" });
  });
  it("neg: anything but a boolean is a 400", async () => {
    as("CENTER_ADMIN");
    expect((await put({ tutorsSeeOwnStudentsOnly: "on" })).status).toBe(400);
  });
});

describe("routes use the guard", () => {
  beforeEach(() => {
    m(prisma.homeworkAssignment.findMany).mockResolvedValue([]);
    m(prisma.homeworkAssignment.count).mockResolvedValue(0);
    m(prisma.studentGoal.findMany).mockResolvedValue([]);
    m(prisma.studentGoal.count).mockResolvedValue(0);
  });

  it("homework list: off = the centre's students; on = the tutor's own", async () => {
    as("TEACHER");
    await listHomework(get("/api/v1/homework"));
    expect(m(prisma.homeworkAssignment.findMany).mock.calls[0][0].where.student).toEqual({ role: "STUDENT", centerId: "c1" });
    switchOn(true);
    await listHomework(get("/api/v1/homework"));
    expect(m(prisma.homeworkAssignment.findMany).mock.calls[1][0].where.student).toEqual(tutorStudentWhere("t1", "c1"));
  });

  it("homework list for one student: switch on and not the tutor's student → 404", async () => {
    switchOn(true);
    as("TEACHER");
    m(prisma.user.count).mockResolvedValue(0);
    expect((await listHomework(get("/api/v1/homework?studentId=s9"))).status).toBe(404);
  });

  it("goals list: on = filtered to the tutor's students; a supervisor still sees the centre", async () => {
    switchOn(true);
    as("TEACHER");
    await listGoals(get("/api/v1/student-goals"));
    expect(m(prisma.studentGoal.findMany).mock.calls[0][0].where.student).toEqual(tutorStudentWhere("t1", "c1"));
    as("CENTER_SUPERVISOR");
    await listGoals(get("/api/v1/student-goals"));
    expect(m(prisma.studentGoal.findMany).mock.calls[1][0].where.student).toEqual({ role: "STUDENT", centerId: "c1" });
  });

  it("a note about another tutor's student: off = readable; on = 404", async () => {
    const note = { id: "n1", studentId: "s9", visibility: "INTERNAL", student: { id: "s9", centerId: "c1", parentId: null } };
    m(prisma.tutorNote.findUnique).mockResolvedValue(note);
    as("TEACHER");
    m(prisma.user.count).mockResolvedValue(1);
    expect((await readNote(get("/api/v1/tutor-notes/n1"), { params: Promise.resolve({ id: "n1" }) })).status).toBe(200);
    switchOn(true);
    m(prisma.user.count).mockResolvedValue(0);
    expect((await readNote(get("/api/v1/tutor-notes/n1"), { params: Promise.resolve({ id: "n1" }) })).status).toBe(404);
  });

  it("traits of another tutor's student with the switch on → 404; the assessor still reads them", async () => {
    switchOn(true);
    m(prisma.user.findUnique).mockResolvedValue({ centerId: "c1", parentId: null });
    m(prisma.studentStrengthWeakness.findMany).mockResolvedValue([]);
    as("TEACHER");
    m(prisma.user.count).mockResolvedValue(0);
    expect((await readTraits(get("/api/v1/student-traits?studentId=s9"))).status).toBe(404);
    as("ASSESSOR");
    m(prisma.user.count).mockResolvedValue(1);
    expect((await readTraits(get("/api/v1/student-traits?studentId=s9"))).status).toBe(200);
  });

  it("reward redemptions (list): switch on → only the tutor's students; another tutor's student → 404", async () => {
    switchOn(true);
    m(prisma.awardRedemption.findMany).mockResolvedValue([]);
    as("TEACHER");
    await listRedemptions(get("/api/v1/award-redemptions"));
    expect(m(prisma.awardRedemption.findMany).mock.calls[0][0].where.student).toEqual(tutorStudentWhere("t1", "c1"));
    m(prisma.user.count).mockResolvedValue(0);
    expect((await listRedemptions(get("/api/v1/award-redemptions?studentId=s9"))).status).toBe(404);
    for (const role of ["ASSESSOR", "FINANCE_ADMIN"]) {
      as(role);
      expect((await listRedemptions(get("/api/v1/award-redemptions"))).status, role).toBe(403);
    }
  });
  it("the switch route: signed in without a centre → 403, not 401", async () => {
    m(authFn).mockResolvedValue({ user: { id: "x", role: "SUPER_ADMIN", centerId: "", name: "S" } });
    expect((await getScope()).status).toBe(403);
    m(authFn).mockResolvedValue(null);
    expect((await getScope()).status).toBe(401);
  });

  it("rewards to hand out: switch on → a tutor's redemption filter is their own students; leaders keep the centre", async () => {
    switchOn(true);
    expect(await redemptionWhere(user("TEACHER"))).toEqual({ student: tutorStudentWhere("t1", "c1") });
    expect(await redemptionWhere(user("CENTER_SUPERVISOR"))).toEqual({ student: { role: "STUDENT", centerId: "c1" } });
  });

  it("deciding another tutor's student's prize with the switch on → 404, nothing changes", async () => {
    switchOn(true);
    as("TEACHER");
    m(prisma.awardRedemption.findFirst).mockResolvedValue(null);
    const res = await decideRedemption(new NextRequest("http://x/api", { method: "PATCH", body: JSON.stringify({ status: "FULFILLED" }) }), { params: Promise.resolve({ id: "r9" }) });
    expect(res.status).toBe(404);
    expect(m(prisma.awardRedemption.findFirst).mock.calls[0][0].where).toEqual({ id: "r9", student: tutorStudentWhere("t1", "c1") });
    expect(prisma.awardRedemption.updateMany).not.toHaveBeenCalled();
  });

  it("GET one redemption: assessors, finance admins and parents → 403; a tutor reads through redemptionWhere; a student their own", async () => {
    const params = { params: Promise.resolve({ id: "r1" }) };
    for (const role of ["ASSESSOR", "FINANCE_ADMIN", "PARENT"]) {
      as(role);
      expect((await readRedemption(get("/api/v1/award-redemptions/r1"), params)).status, role).toBe(403);
    }
    expect(prisma.awardRedemption.findFirst).not.toHaveBeenCalled();
    switchOn(true);
    as("TEACHER");
    m(prisma.awardRedemption.findFirst).mockResolvedValueOnce(null);
    expect((await readRedemption(get("/api/v1/award-redemptions/r1"), params)).status).toBe(404);
    expect(m(prisma.awardRedemption.findFirst).mock.calls[0][0].where).toEqual({ id: "r1", student: tutorStudentWhere("t1", "c1") });
    as("STUDENT");
    m(prisma.awardRedemption.findFirst).mockResolvedValueOnce({ id: "r1" });
    expect((await readRedemption(get("/api/v1/award-redemptions/r1"), params)).status).toBe(200);
    expect(m(prisma.awardRedemption.findFirst).mock.calls[1][0].where).toEqual({ id: "r1", student: { role: "STUDENT", id: "t1", centerId: "c1" } });
  });
});
