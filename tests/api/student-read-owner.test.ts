// @featuretrace:tutor-student-scope — AUD-simplify-7 (M5): every "may this user read this student" check goes through
// canReadStudent / studentReadWhere. Per role, across routes: super admin any student; leaders, assessor, finance admin
// their centre; a tutor their centre, or only their own while the centre switch is on; a parent their own children in their
// centre; a student themselves. Anything else is 404, never a hint that the record exists.
// Layer: test
// Data flow: tests → GET routes (assessments, traits, goal, note, help request, homework, stars, placement, lesson completions)
//            + absences POST → canReadStudent → fake prisma.user.count over a three-student fixture (centre-scoped)
// Related: lib/tutor-student-access.ts
import type { Mock } from "vitest";
import type { Session } from "next-auth";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth as authFn } from "@/lib/auth";
import { studentReadWhere } from "@/lib/tutor-student-access";
import { GET as getAssessments, POST as postAssessment } from "@/app/api/v1/assessments/route";
import { GET as getTraits, POST as postTrait } from "@/app/api/v1/student-traits/route";
import { GET as getGoal, PATCH as patchGoal, DELETE as deleteGoal } from "@/app/api/v1/student-goals/[id]/route";
import { GET as getNote } from "@/app/api/v1/tutor-notes/[id]/route";
import { GET as getHelp } from "@/app/api/academic/help-requests/[id]/route";
import { GET as getHomework } from "@/app/api/v1/homework/[id]/route";
import { GET as getStars } from "@/app/api/v1/tutor-stars/route";
import { GET as getPlacement } from "@/app/api/v1/student-placements/[id]/route";
import { GET as getCompletions } from "@/app/api/v1/student-placements/[id]/lesson-completions/route";
import { POST as reportAbsence } from "@/app/api/v1/absences/route";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    center: { findUnique: vi.fn() },
    user: { count: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn() },
    subjectAssessment: { findMany: vi.fn() },
    studentStrengthWeakness: { findMany: vi.fn() },
    studentGoal: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
    tutorNote: { findUnique: vi.fn() },
    helpRequest: { findUnique: vi.fn() },
    homeworkAssignment: { findUnique: vi.fn() },
    studentAgeAssessment: { findUnique: vi.fn() },
    ageLessonCompletion: { findMany: vi.fn() },
    studentSessionEnrollment: { findUnique: vi.fn() },
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn(), auditCreate: vi.fn(), auditDelete: vi.fn(), createAuditLog: vi.fn() }));
vi.mock("@/lib/centre-privacy", () => ({ privacyFor: vi.fn(async () => ({ parentsSeeHelpRequests: true })) }));
vi.mock("@/lib/rewards/load", () => ({ starsForStudent: vi.fn(async () => ({ total: 0, recent: [] })) }));

const m = <T>(fn: T) => fn as unknown as Mock;

type Student = { id: string; centerId: string; parentId: string; tutors: string[] };
const STUDENTS: Student[] = [
  { id: "s1", centerId: "c1", parentId: "p1", tutors: ["t1"] },
  { id: "s2", centerId: "c1", parentId: "p2", tutors: ["t2"] },
  { id: "s9", centerId: "c2", parentId: "p9", tutors: ["t9"] },
];
const byId = (id: string) => STUDENTS.find((s) => s.id === id)!;

type Where = Record<string, unknown>;
/** Just enough of Prisma's UserWhereInput for studentReadWhere and tutorStudentWhere. */
function matches(s: Student, w: Where): boolean {
  return Object.entries(w).every(([k, v]) => {
    if (k === "AND") return (v as Where[]).every((x) => matches(s, x));
    if (k === "OR") return (v as Where[]).some((x) => matches(s, x));
    if (k === "role") return v === "STUDENT";
    if (k === "id") return typeof v === "string" ? s.id === v : (v as { in: string[] }).in.includes(s.id);
    if (k === "centerId") return s.centerId === v;
    if (k === "parentId") return s.parentId === v;
    const tutor = (JSON.stringify(v).match(/"(?:teacherId|tutorId)":"([^"]+)"/) ?? [])[1];
    if (k === "enrollments" || k === "studentSessionEnrollments") return !!tutor && s.tutors.includes(tutor);
    throw new Error(`fake where: unknown key ${k}`);
  });
}

type Viewer = { id: string; role: string; centerId: string | null };
const V = {
  superAdmin: { id: "sa", role: "SUPER_ADMIN", centerId: null },
  admin: { id: "a1", role: "CENTER_ADMIN", centerId: "c1" },
  otherAdmin: { id: "a2", role: "CENTER_ADMIN", centerId: "c2" },
  supervisor: { id: "v1", role: "CENTER_SUPERVISOR", centerId: "c1" },
  assessor: { id: "as1", role: "ASSESSOR", centerId: "c1" },
  finance: { id: "f1", role: "FINANCE_ADMIN", centerId: "c1" },
  tutor: { id: "t1", role: "TEACHER", centerId: "c1" },
  parent: { id: "p1", role: "PARENT", centerId: "c1" },
  student: { id: "s1", role: "STUDENT", centerId: "c1" },
} satisfies Record<string, Viewer>;

let switchIsOn = false;
const as = (v: Viewer) => m(authFn).mockResolvedValue({ user: { ...v, name: "U", email: "u@x" } } as unknown as Session);
const get = (url: string) => new NextRequest(`http://x${url}`);
const send = (url: string, method: string, body: unknown) =>
  new NextRequest(`http://x${url}`, { method, body: JSON.stringify(body), headers: { "content-type": "application/json" } });
const params = (id: string) => ({ params: Promise.resolve({ id }) });

/** Every record names its student; the routes' own selects get the student's centre and parent from the fixture. */
function recordFor(studentId: string) {
  const s = byId(studentId);
  const student = { id: s.id, name: "Kid", email: "k@x", role: "STUDENT", centerId: s.centerId, parentId: s.parentId, dateOfBirth: new Date("2000-01-01") };
  return { id: "r1", studentId, centreId: s.centerId, visibility: "EXTERNAL", student, subject: "MATHS", tutorId: "t9", content: "", createdAt: new Date(), promotionAttempts: [] };
}

beforeEach(() => {
  vi.clearAllMocks();
  switchIsOn = false;
  m(prisma.center.findUnique).mockImplementation(async () => ({ settings: { tutorsSeeOwnStudentsOnly: switchIsOn } }));
  m(prisma.user.count).mockImplementation(async ({ where }: { where: Where }) => STUDENTS.filter((s) => matches(s, where)).length);
  m(prisma.user.findFirst).mockImplementation(async ({ where }: { where: Where }) => {
    const s = STUDENTS.find((x) => matches(x, where));
    return s ? { id: s.id, name: "Kid", centerId: s.centerId } : null;
  });
  m(prisma.user.findUnique).mockImplementation(async ({ where }: { where: { id: string } }) => {
    const s = STUDENTS.find((x) => x.id === where.id);
    return s ? { ...s, role: "STUDENT", name: "Kid" } : null;
  });
  for (const fn of [prisma.subjectAssessment.findMany, prisma.studentStrengthWeakness.findMany, prisma.ageLessonCompletion.findMany]) {
    m(fn).mockResolvedValue([]);
  }
});

/** One read route: given a student, set the record up and call it. */
type Reader = (studentId: string) => Promise<Response>;
const one = (mockFn: unknown, call: () => Promise<Response>): Reader => async (studentId) => {
  m(mockFn).mockResolvedValue(recordFor(studentId));
  return call();
};
const ROUTES: Record<string, Reader> = {
  "GET /api/v1/assessments": (id) => getAssessments(get(`/api/v1/assessments?studentId=${id}`)),
  "GET /api/v1/student-traits": (id) => getTraits(get(`/api/v1/student-traits?studentId=${id}`)),
  "GET /api/v1/student-goals/[id]": one(prisma.studentGoal.findUnique, () => getGoal(get("/g"), params("r1"))),
  "GET /api/v1/tutor-notes/[id]": one(prisma.tutorNote.findUnique, () => getNote(get("/n"), params("r1"))),
  "GET /api/academic/help-requests/[id]": one(prisma.helpRequest.findUnique, () => getHelp(get("/h"), params("r1"))),
  "GET /api/v1/homework/[id]": one(prisma.homeworkAssignment.findUnique, () => getHomework(get("/hw"), params("r1"))),
  "GET /api/v1/tutor-stars": (id) => getStars(get(`/api/v1/tutor-stars?studentId=${id}`)),
  "GET /api/v1/student-placements/[id]": one(prisma.studentAgeAssessment.findUnique, () => getPlacement(get("/p"), params("r1"))),
  "GET /api/v1/student-placements/[id]/lesson-completions": one(prisma.studentAgeAssessment.findUnique, () => getCompletions(get("/c"), params("r1"))),
};

/** Who may read whom (switch off unless the case says so). FINANCE_ADMIN keeps whatever its role gate gave it (owner). */
const CASES: { name: string; viewer: Viewer; studentId: string; ok: boolean; switchOn?: boolean }[] = [
  { name: "super admin, another centre's student", viewer: V.superAdmin, studentId: "s9", ok: true },
  { name: "centre admin, a student in the centre", viewer: V.admin, studentId: "s2", ok: true },
  { name: "neg: centre admin, another centre's student", viewer: V.otherAdmin, studentId: "s1", ok: false },
  { name: "supervisor, switch on: still the whole centre", viewer: V.supervisor, studentId: "s2", ok: true, switchOn: true },
  { name: "tutor, switch off: another tutor's student", viewer: V.tutor, studentId: "s2", ok: true },
  { name: "neg: tutor, switch on: another tutor's student", viewer: V.tutor, studentId: "s2", ok: false, switchOn: true },
  { name: "tutor, switch on: their own student", viewer: V.tutor, studentId: "s1", ok: true, switchOn: true },
  { name: "neg: tutor, another centre's student", viewer: V.tutor, studentId: "s9", ok: false },
  { name: "parent, own child", viewer: V.parent, studentId: "s1", ok: true },
  { name: "neg: parent, another family's child in the centre", viewer: V.parent, studentId: "s2", ok: false },
  { name: "neg: parent, another centre's child", viewer: V.parent, studentId: "s9", ok: false },
  { name: "student, themselves", viewer: V.student, studentId: "s1", ok: true },
  { name: "neg: student, a classmate", viewer: V.student, studentId: "s2", ok: false },
];

describe("every student read goes through canReadStudent", () => {
  for (const [route, read] of Object.entries(ROUTES)) {
    describe(route, () => {
      for (const c of CASES) {
        it(`${c.name} → ${c.ok ? "allowed" : "404"}`, async () => {
          switchIsOn = !!c.switchOn;
          as(c.viewer);
          const res = await read(c.studentId);
          if (c.ok) expect(res.status, await res.clone().text()).toBe(200);
          else expect(res.status).toBe(404);
        });
      }
    });
  }

  it("finance admin is unchanged (owner): reads assessments and traits in their centre, not another centre's", async () => {
    as(V.finance);
    expect((await ROUTES["GET /api/v1/assessments"]("s2")).status).toBe(200);
    expect((await ROUTES["GET /api/v1/student-traits"]("s2")).status).toBe(200);
    expect((await ROUTES["GET /api/v1/assessments"]("s9")).status).toBe(404);
  });

  it("the assessor reads the centre whatever the switch", async () => {
    switchIsOn = true;
    as(V.assessor);
    expect((await ROUTES["GET /api/v1/student-traits"]("s2")).status).toBe(200);
  });

  it("edge: a record whose own centre isn't the viewer's is 404 even when the student is readable (help request, placement)", async () => {
    as(V.admin);
    m(prisma.helpRequest.findUnique).mockResolvedValue({ ...recordFor("s2"), centreId: "c2" });
    expect((await getHelp(get("/h"), params("r1"))).status).toBe(404);
    m(prisma.studentAgeAssessment.findUnique).mockResolvedValue({ ...recordFor("s2"), centreId: "c2" });
    expect((await getPlacement(get("/p"), params("r1"))).status).toBe(404);
  });

  it("edge: a student who moved centre: the old centre's staff keep the help request and placement (UX-3); the new centre's don't; an own-only tutor needs the student", async () => {
    const moved = { ...recordFor("s9"), centreId: "c1" }; // s9 now lives in c2
    m(prisma.helpRequest.findUnique).mockResolvedValue(moved);
    m(prisma.studentAgeAssessment.findUnique).mockResolvedValue(moved);
    as(V.admin);
    expect((await getHelp(get("/h"), params("r1"))).status).toBe(200);
    expect((await getPlacement(get("/p"), params("r1"))).status).toBe(200);
    as(V.otherAdmin);
    expect((await getHelp(get("/h"), params("r1"))).status).toBe(404);
    expect((await getPlacement(get("/p"), params("r1"))).status).toBe(404);
    as(V.tutor);
    expect((await getHelp(get("/h"), params("r1"))).status).toBe(200);
    switchIsOn = true;
    expect((await getHelp(get("/h"), params("r1"))).status).toBe(404);
    expect((await getPlacement(get("/p"), params("r1"))).status).toBe(404);
  });

  it("edge: super admin asking for a user who isn't a student gets 404, not an empty list", async () => {
    as(V.superAdmin);
    expect((await ROUTES["GET /api/v1/assessments"]("nobody")).status).toBe(404);
  });
});

describe("writes that used a hand-written copy", () => {
  it("neg: another centre's admin can't add an assessment or a trait for the student (404)", async () => {
    as(V.otherAdmin);
    expect((await postAssessment(send("/a", "POST", { studentId: "s1", courseId: "k1", assessedGradeLevel: 3 }))).status).toBe(404);
    expect((await postTrait(send("/t", "POST", { studentId: "s1", type: "STRENGTH", description: "x" }))).status).toBe(404);
  });

  it("goal PATCH and DELETE: another centre's admin → 404; switch on: another tutor's student → 404", async () => {
    m(prisma.studentGoal.findUnique).mockResolvedValue(recordFor("s1"));
    as(V.otherAdmin);
    expect((await patchGoal(send("/g", "PATCH", { isAchieved: true }), params("r1"))).status).toBe(404);
    expect((await deleteGoal(get("/g"), params("r1"))).status).toBe(404);
    expect(prisma.studentGoal.delete).not.toHaveBeenCalled();
    switchIsOn = true;
    m(prisma.studentGoal.findUnique).mockResolvedValue(recordFor("s2"));
    as(V.tutor);
    expect((await patchGoal(send("/g", "PATCH", { isAchieved: true }), params("r1"))).status).toBe(404);
    expect(prisma.studentGoal.update).not.toHaveBeenCalled();
  });

  it("absence report: a parent's own child gets past the check; another family's child or another centre's → 404", async () => {
    as(V.parent);
    const body = (studentId: string) => send("/abs", "POST", { sessionId: "x1", studentId });
    m(prisma.studentSessionEnrollment.findUnique).mockResolvedValue(null);
    expect((await reportAbsence(body("s2"))).status).toBe(404);
    expect((await reportAbsence(body("s9"))).status).toBe(404);
    expect(prisma.studentSessionEnrollment.findUnique).not.toHaveBeenCalled();
    await reportAbsence(body("s1"));
    expect(prisma.studentSessionEnrollment.findUnique).toHaveBeenCalled();
  });
});

describe("studentReadWhere: families are held to their centre", () => {
  it("a parent's children and a student's self are in the viewer's centre; no centre: nobody", async () => {
    expect(await studentReadWhere(V.parent)).toEqual({ role: "STUDENT", parentId: "p1", centerId: "c1" });
    expect(await studentReadWhere(V.student)).toEqual({ role: "STUDENT", id: "s1", centerId: "c1" });
    expect(await studentReadWhere({ ...V.parent, centerId: null })).toEqual({ id: { in: [] } });
  });
});
