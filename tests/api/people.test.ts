// @featuretrace:people — R2-5a: families and students added, edited and deactivated in the app (centre-scoped, audited).
// Layer: test
// Data flow: tests → personFields · signInBlocked (pure) · POST /api/v1/families · POST /api/v1/families/[id]/students · PATCH /api/v1/people/[id]
import { readFileSync } from "node:fs";
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate, auditUpdate } from "@/lib/audit";
import { personFields, signInBlocked, schoolYearOf } from "@/lib/people";
import { POST as addFamily } from "@/app/api/v1/families/route";
import { POST as addStudent } from "@/app/api/v1/families/[id]/students/route";
import { PATCH as editPerson } from "@/app/api/v1/people/[id]/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));
vi.mock("@/lib/academic/route-helpers", async (orig) => ({ ...(await orig<object>()), centreTimezone: vi.fn(async () => "Australia/Sydney") }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() } } }));

const m = <T>(fn: T) => fn as unknown as Mock;
const NOW = new Date("2026-12-09T01:00:00Z"); // 9 Dec 2026, Sydney
const today = "2026-12-09";
const as = (role: string, id = "admin1", centerId = "c1") => m(auth).mockResolvedValue({ user: { id, name: role, role, centerId } });
const req = (body: unknown) => new NextRequest("http://localhost/api", { method: "POST", body: JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  m(prisma.user.create).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "new1", ...data }));
  m(prisma.user.update).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "p1", ...data }));
});
afterEach(() => vi.useRealTimers());

describe("personFields (pure)", () => {
  it("negative: no name, a bad email, a future or impossible birth date, an unknown school year", () => {
    expect(personFields({ name: " ", email: "a@b.co" }, "PARENT", today, true)).toEqual({ error: "Write their name." });
    expect(personFields({ name: "Ann", email: "nope" }, "PARENT", today, true)).toEqual({ error: "That email address isn't valid." });
    expect(personFields({ name: "Kid", email: "k@b.co", dateOfBirth: "2027-01-01" }, "STUDENT", today, true)).toEqual({ error: "The date of birth can't be in the future." });
    expect(personFields({ name: "Kid", email: "k@b.co", dateOfBirth: "2018-02-30" }, "STUDENT", today, true)).toEqual({ error: "That date isn't valid." });
    expect(personFields({ name: "Kid", email: "k@b.co" }, "STUDENT", today, true)).toEqual({ error: "Add their date of birth." });
    expect(personFields({ name: "Kid", email: "k@b.co", dateOfBirth: "0201-05-04" }, "STUDENT", today, true)).toEqual({ error: "Check the year of birth." });
    expect(personFields({ name: "Kid", email: "k@b.co", dateOfBirth: "1925-12-31" }, "STUDENT", today, true)).toEqual({ error: "Check the year of birth." });
    expect(personFields({ name: "Kid", email: "k@b.co", dateOfBirth: "2018-02-03", schoolYear: 13 }, "STUDENT", today, true)).toEqual({ error: "Pick a school year from Foundation to Year 12." });
    expect(personFields({ name: "Ann", email: "a@b.co", phone: "call me" }, "PARENT", today, true)).toEqual({ error: "That phone number isn't valid." });
  });
  it("positive: trimmed, email lower-cased; the school year is stored as the year the child was in Foundation", () => {
    expect(personFields({ name: " Ann Lee ", email: " Ann@B.co ", phone: "+61 400 000 000" }, "PARENT", today, true)).toEqual({
      data: { name: "Ann Lee", email: "ann@b.co", phone: "+61 400 000 000" },
    });
    expect(personFields({ name: "Kid", email: "k@b.co", dateOfBirth: "2018-02-03", schoolYear: 3 }, "STUDENT", today, true)).toEqual({
      data: { name: "Kid", email: "k@b.co", dateOfBirth: new Date("2018-02-03T00:00:00Z"), foundationYear: 2023 },
    });
    expect(schoolYearOf(2023, 2026)).toBe(3);
    expect("data" in personFields({ name: "Adult", email: "a@b.co", dateOfBirth: "1926-01-01" }, "STUDENT", today, true)).toBe(true);
    expect(schoolYearOf(2026, 2027)).toBe(1);
    expect(schoolYearOf(null, 2026)).toBeNull();
  });
  it("edge: on edit only the fields sent change; an empty phone clears it", () => {
    expect(personFields({ phone: "" }, "PARENT", today, false)).toEqual({ data: { phone: null } });
  });
  it("signInBlocked: a deactivated account can't sign in; lib/auth checks it at sign-in and on refresh", () => {
    expect(signInBlocked({ deactivatedAt: new Date() })).toBe(true);
    expect(signInBlocked({ deactivatedAt: null })).toBe(false);
    expect(readFileSync("lib/auth.ts", "utf8").match(/signInBlocked\(/g)?.length).toBeGreaterThanOrEqual(2);
  });
});

describe("POST /api/v1/families", () => {
  it("positive: a supervisor adds a parent in their own centre, audited, with no password anyone knows", async () => {
    as("CENTER_SUPERVISOR");
    m(prisma.user.findUnique).mockResolvedValue(null);
    const res = await addFamily(req({ name: "Ann Lee", email: "ann@b.co", phone: "0400 000 000" }));
    expect(res.status).toBe(201);
    const data = m(prisma.user.create).mock.calls[0][0].data;
    expect(data).toMatchObject({ role: "PARENT", centerId: "c1", email: "ann@b.co" });
    expect(data.password).toMatch(/^\$2[aby]\$/);
    expect(auditCreate).toHaveBeenCalledWith("admin1", "CENTER_SUPERVISOR", "CENTER_SUPERVISOR", "User", "new1", expect.not.objectContaining({ password: expect.anything() }), "c1", undefined);
  });
  it("negative: a tutor is refused; a centre in the body is refused; a taken email is a 409", async () => {
    as("TEACHER");
    expect((await addFamily(req({ name: "A", email: "a@b.co" }))).status).toBe(403);
    as("CENTER_ADMIN");
    expect((await addFamily(req({ name: "A", email: "a@b.co", centerId: "c2" }))).status).toBe(400);
    m(prisma.user.findUnique).mockResolvedValue({ id: "x" });
    const dup = await addFamily(req({ name: "A", email: "a@b.co" }));
    expect(dup.status).toBe(409);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });
});

describe("POST /api/v1/families/[id]/students", () => {
  const parent = (over: Record<string, unknown> = {}) => ({ id: "p1", role: "PARENT", centerId: "c1", deactivatedAt: null, ...over });
  it("positive: twins with the same name are two students under one parent, in the parent's centre", async () => {
    as("CENTER_ADMIN");
    for (const email of ["t1@b.co", "t2@b.co"]) {
      m(prisma.user.findUnique).mockImplementation(async ({ where }: { where: { id?: string } }) => (where.id ? parent() : null));
      const res = await addStudent(req({ name: "Sam Lee", email, dateOfBirth: "2018-02-03", schoolYear: 3 }), ctx("p1"));
      expect(res.status).toBe(201);
    }
    const calls = m(prisma.user.create).mock.calls.map((c) => c[0].data);
    expect(calls).toHaveLength(2);
    expect(calls[0]).toMatchObject({ role: "STUDENT", parentId: "p1", centerId: "c1", foundationYear: 2023, ageTier: "TIER1" });
    expect(auditCreate).toHaveBeenCalledTimes(2);
  });
  it("negative: a parent in another centre, or not a parent, is 404; a future birth date is 400", async () => {
    as("CENTER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValueOnce(parent({ centerId: "c2" }));
    expect((await addStudent(req({ name: "S", email: "s@b.co", dateOfBirth: "2018-02-03" }), ctx("p1"))).status).toBe(404);
    m(prisma.user.findUnique).mockResolvedValueOnce(parent({ role: "TEACHER" }));
    expect((await addStudent(req({ name: "S", email: "s@b.co", dateOfBirth: "2018-02-03" }), ctx("p1"))).status).toBe(404);
    m(prisma.user.findUnique).mockResolvedValueOnce(parent());
    expect((await addStudent(req({ name: "S", email: "s@b.co", dateOfBirth: "2030-01-01" }), ctx("p1"))).status).toBe(400);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/v1/people/[id]", () => {
  const person = (over: Record<string, unknown> = {}) => ({
    id: "s1", role: "STUDENT", centerId: "c1", name: "Sam", email: "s@b.co", phone: null, dateOfBirth: new Date("2018-02-03"), foundationYear: 2023, deactivatedAt: null, ...over,
  });
  const patch = (body: unknown, id = "s1") => editPerson(new NextRequest("http://localhost/api", { method: "PATCH", body: JSON.stringify(body) }), ctx(id));
  it("positive: edit a name; deactivate keeps the record and is audited with before and after", async () => {
    as("CENTER_SUPERVISOR");
    m(prisma.user.findUnique).mockResolvedValue(person());
    expect((await patch({ name: "Samuel" })).status).toBe(200);
    expect(m(prisma.user.update).mock.calls[0][0].data).toEqual({ name: "Samuel" });
    expect((await patch({ active: false })).status).toBe(200);
    expect(m(prisma.user.update).mock.calls[1][0].data).toEqual({ deactivatedAt: NOW });
    expect(auditUpdate).toHaveBeenLastCalledWith("admin1", "CENTER_SUPERVISOR", "CENTER_SUPERVISOR", "User", "s1", { deactivatedAt: null }, { deactivatedAt: NOW }, "c1", undefined);
    m(prisma.user.findUnique).mockResolvedValue(person({ deactivatedAt: NOW }));
    expect((await patch({ active: true })).status).toBe(200);
    expect(m(prisma.user.update).mock.calls[2][0].data).toEqual({ deactivatedAt: null });
  });
  it("negative: staff are R2-5b's (403 here); another centre is 404; a centre or role in the body is refused; nobody deactivates themselves", async () => {
    as("CENTER_SUPERVISOR");
    m(prisma.user.findUnique).mockResolvedValue(person({ role: "TEACHER" }));
    expect((await patch({ name: "X" })).status).toBe(403);
    m(prisma.user.findUnique).mockResolvedValue(person({ centerId: "c2" }));
    expect((await patch({ name: "X" })).status).toBe(404);
    m(prisma.user.findUnique).mockResolvedValue(person());
    expect((await patch({ centerId: "c2" })).status).toBe(400);
    expect((await patch({ role: "CENTER_ADMIN" })).status).toBe(400);
    as("CENTER_ADMIN", "s1");
    expect((await patch({ active: false })).status).toBe(400);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});

describe("deactivated people leave the pickers (R2-5a)", () => {
  it("positive: each student or tutor picker filters deactivatedAt: null", () => {
    const pickers = [
      "app/dashboard/tutor/planner/page.tsx",
      "app/dashboard/tutor/assessments/create/page.tsx",
      "app/admin/classes/create/page.tsx",
      "app/admin/classes/[id]/edit/page.tsx",
      "app/dashboard/supervisor/fees/page.tsx",
      "app/api/academic/homework/batch/route.ts",
    ];
    expect(pickers.filter((f) => !readFileSync(f, "utf8").includes("deactivatedAt: null"))).toEqual([]);
  });
});
