// @featuretrace:people — R2-5b: staff added by a centre admin, role changes (upward ones approved by someone else),
// deactivation only once sessions and marking are handed over.
// Layer: test
// Data flow: tests → canAssignRole · roleChange · roleChangeBlock (pure) · POST /api/v1/staff · PATCH /api/v1/people/[id]
//            · POST /api/v1/people/[id]/handover · POST /api/governance/approvals/[id]/approve (ROLE_CHANGE)
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate, auditUpdate } from "@/lib/audit";
import { findConflicts } from "@/lib/tutoring/booking-conflicts";
import { canAssignRole, roleChange, roleChangeBlock } from "@/lib/staff";
import { POST as addStaff } from "@/app/api/v1/staff/route";
import { PATCH as editPerson } from "@/app/api/v1/people/[id]/route";
import { POST as handover } from "@/app/api/v1/people/[id]/handover/route";
import { POST as approve } from "@/app/api/governance/approvals/[id]/approve/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn(), auditApprove: vi.fn() }));
vi.mock("@/lib/academic/route-helpers", async (orig) => ({ ...(await orig<object>()), centreTimezone: vi.fn(async () => "Australia/Sydney") }));
vi.mock("@/lib/tutoring/booking-conflicts", async (orig) => ({ ...(await orig<object>()), findConflicts: vi.fn() }));
vi.mock("@/lib/prisma", () => {
  const p = {
    user: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn(), count: vi.fn() },
    session: { findMany: vi.fn(), count: vi.fn(), update: vi.fn() },
    workMark: { count: vi.fn(), updateMany: vi.fn() },
    approvalRequest: { create: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
    $transaction: vi.fn(),
  };
  p.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(p));
  return { prisma: p };
});

const m = <T>(fn: T) => fn as unknown as Mock;
const NOW = new Date("2026-12-09T01:00:00Z");
const as = (role: string, id = "boss", centerId = "c1") => m(auth).mockResolvedValue({ user: { id, name: role, email: `${id}@x`, role, centerId } });
const req = (body: unknown, method = "POST") => new NextRequest("http://localhost/api", { method, body: JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const staff = (over: Record<string, unknown> = {}) => ({
  id: "t1", role: "TEACHER", centerId: "c1", name: "Priya", email: "p@x", phone: null, dateOfBirth: null, foundationYear: null, deactivatedAt: null, ...over,
});
const noConflicts = { tutor: [], room: [], students: [] };

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  m(prisma.user.create).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "new1", ...data }));
  m(prisma.user.update).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "t1", ...data }));
  m(prisma.user.updateMany).mockResolvedValue({ count: 1 });
  m(prisma.session.count).mockResolvedValue(0);
  m(prisma.workMark.count).mockResolvedValue(0);
  m(prisma.user.count).mockResolvedValue(2);
  m(prisma.approvalRequest.findFirst).mockResolvedValue(null);
  m(prisma.approvalRequest.create).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "ap1", ...data }));
  m(findConflicts).mockResolvedValue(noConflicts);
});
afterEach(() => vi.useRealTimers());

describe("rules (pure)", () => {
  it("canAssignRole: a centre admin adds any staff role but centre admin; only a super admin adds a centre admin; nobody else adds staff", () => {
    expect(["TEACHER", "ASSESSOR", "FINANCE_ADMIN", "CENTER_SUPERVISOR"].every((r) => canAssignRole("CENTER_ADMIN", r))).toBe(true);
    expect(canAssignRole("CENTER_ADMIN", "CENTER_ADMIN")).toBe(false);
    expect(canAssignRole("SUPER_ADMIN", "CENTER_ADMIN")).toBe(true);
    expect(canAssignRole("CENTER_SUPERVISOR", "TEACHER")).toBe(false);
    expect(canAssignRole("SUPER_ADMIN", "SUPER_ADMIN")).toBe(false);
    expect(canAssignRole("SUPER_ADMIN", "PARENT")).toBe(false);
  });
  it("roleChange: up needs approval; down and sideways don't", () => {
    expect(roleChange("TEACHER", "CENTER_SUPERVISOR")).toBe("up");
    expect(roleChange("CENTER_SUPERVISOR", "TEACHER")).toBe("down");
    expect(roleChange("TEACHER", "ASSESSOR")).toBe("down");
  });
  it("roleChangeBlock: not your own request; a move to centre admin needs a super admin", () => {
    expect(roleChangeBlock({ id: "a", role: "CENTER_ADMIN" }, { requestedById: "a", to: "CENTER_SUPERVISOR" })).toMatch(/your own/);
    expect(roleChangeBlock({ id: "b", role: "CENTER_ADMIN" }, { requestedById: "a", to: "CENTER_SUPERVISOR" })).toBeNull();
    expect(roleChangeBlock({ id: "b", role: "CENTER_ADMIN" }, { requestedById: "a", to: "CENTER_ADMIN" })).toMatch(/super admin/);
    expect(roleChangeBlock({ id: "s", role: "SUPER_ADMIN" }, { requestedById: "a", to: "CENTER_ADMIN" })).toBeNull();
    expect(roleChangeBlock({ id: "f", role: "FINANCE_ADMIN" }, { requestedById: "a", to: "TEACHER" })).toMatch(/centre admin/);
  });
});

describe("POST /api/v1/staff", () => {
  it("positive: a centre admin adds a tutor in their centre, audited, no password", async () => {
    as("CENTER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValue(null);
    const res = await addStaff(req({ name: "Sam Tutor", email: "sam@x.co", role: "TEACHER" }));
    expect(res.status).toBe(201);
    expect(m(prisma.user.create).mock.calls[0][0].data).toMatchObject({ role: "TEACHER", centerId: "c1", email: "sam@x.co" });
    expect(auditCreate).toHaveBeenCalledWith("boss", "CENTER_ADMIN", "CENTER_ADMIN", "User", "new1", expect.objectContaining({ role: "TEACHER" }), "c1", undefined);
  });
  it("negative: a supervisor can't add staff; a centre admin can't add a centre admin; families and unknown roles are refused", async () => {
    as("CENTER_SUPERVISOR");
    expect((await addStaff(req({ name: "A", email: "a@x.co", role: "TEACHER" }))).status).toBe(403);
    as("CENTER_ADMIN");
    expect((await addStaff(req({ name: "A", email: "a@x.co", role: "CENTER_ADMIN" }))).status).toBe(403);
    expect((await addStaff(req({ name: "A", email: "a@x.co", role: "PARENT" }))).status).toBe(400);
    expect((await addStaff(req({ name: "A", email: "a@x.co", role: "WIZARD" }))).status).toBe(400);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/v1/people/[id] — staff", () => {
  const patch = (body: unknown, id = "t1") => editPerson(req(body, "PATCH"), ctx(id));
  it("positive: a downward move applies at once and is audited", async () => {
    as("CENTER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValue(staff({ role: "CENTER_SUPERVISOR" }));
    expect((await patch({ role: "TEACHER" })).status).toBe(200);
    expect(m(prisma.user.update).mock.calls[0][0].data).toEqual({ role: "TEACHER" });
    expect(auditUpdate).toHaveBeenCalledWith("boss", "CENTER_ADMIN", "CENTER_ADMIN", "User", "t1", { role: "CENTER_SUPERVISOR" }, { role: "TEACHER" }, "c1", undefined);
  });
  it("positive: an upward move becomes an approval request (202), the role is unchanged", async () => {
    as("CENTER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValue(staff());
    const res = await patch({ role: "CENTER_SUPERVISOR" });
    expect(res.status).toBe(202);
    expect(m(prisma.approvalRequest.create).mock.calls[0][0].data).toMatchObject({
      type: "ROLE_CHANGE", resourceType: "User", resourceId: "t1", centreId: "c1", requestedById: "boss", metadata: { from: "TEACHER", to: "CENTER_SUPERVISOR", name: "Priya" },
    });
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
  it("negative: a supervisor can't edit staff; one request at a time; nobody changes their own role; families can't become staff", async () => {
    as("CENTER_SUPERVISOR");
    m(prisma.user.findUnique).mockResolvedValue(staff());
    expect((await patch({ name: "X" })).status).toBe(403);
    as("CENTER_ADMIN");
    m(prisma.approvalRequest.findFirst).mockResolvedValue({ id: "ap0" });
    expect((await patch({ role: "CENTER_SUPERVISOR" })).status).toBe(409);
    m(prisma.user.findUnique).mockResolvedValue(staff({ id: "boss", role: "CENTER_ADMIN" }));
    expect((await patch({ role: "TEACHER" }, "boss")).status).toBe(400);
    m(prisma.user.findUnique).mockResolvedValue(staff({ role: "PARENT" }));
    expect((await patch({ role: "TEACHER" })).status).toBe(400);
    m(prisma.user.findUnique).mockResolvedValue(staff({ role: "SUPER_ADMIN" }));
    expect((await patch({ name: "X" })).status).toBe(403);
    // Review on #136: another centre admin's details are a super admin's to change; your own are yours.
    m(prisma.user.findUnique).mockResolvedValue(staff({ id: "admin2", role: "CENTER_ADMIN" }));
    expect((await patch({ name: "X" }, "admin2")).status).toBe(403);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
  it("negative: deactivating a tutor who still holds sessions or marking is refused with what they hold", async () => {
    as("CENTER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValue(staff());
    m(prisma.session.count).mockResolvedValue(3);
    m(prisma.workMark.count).mockResolvedValue(1);
    const res = await patch({ active: false });
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ held: { sessions: 3, marking: 1 } });
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
  it("edge: the centre's last active centre admin can't be deactivated or moved down", async () => {
    as("SUPER_ADMIN", "root");
    m(prisma.user.findUnique).mockResolvedValue(staff({ role: "CENTER_ADMIN" }));
    m(prisma.user.count).mockResolvedValue(1);
    expect((await patch({ active: false })).status).toBe(409);
    expect((await patch({ role: "TEACHER" })).status).toBe(409);
  });
  it("edge: a centre admin edits their own name", async () => {
    as("CENTER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValue(staff({ id: "boss", role: "CENTER_ADMIN" }));
    expect((await patch({ name: "Boss Lee" }, "boss")).status).toBe(200);
  });
  it("positive: with nothing held, deactivation goes through", async () => {
    as("CENTER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValue(staff());
    expect((await patch({ active: false })).status).toBe(200);
    expect(m(prisma.user.update).mock.calls[0][0].data).toEqual({ deactivatedAt: NOW });
  });
});

describe("POST /api/v1/people/[id]/handover", () => {
  const upcoming = [
    { id: "s1", title: "Maths Mon", startTime: new Date("2026-12-10T05:00:00Z"), endTime: new Date("2026-12-10T06:00:00Z"), duration: 60 },
    { id: "s2", title: "Maths Wed", startTime: new Date("2026-12-12T05:00:00Z"), endTime: new Date("2026-12-12T06:00:00Z"), duration: 60 },
  ];
  it("positive: sessions move to the colleague unless they clash (skipped and named); drafts move to the marker", async () => {
    as("CENTER_ADMIN");
    m(prisma.user.findUnique).mockImplementation(async ({ where }: { where: { id: string } }) =>
      where.id === "t1" ? staff() : staff({ id: where.id, role: where.id === "a1" ? "ASSESSOR" : "TEACHER", name: "Colleague" }),
    );
    m(prisma.session.findMany).mockResolvedValue(upcoming);
    m(findConflicts).mockResolvedValueOnce(noConflicts).mockResolvedValueOnce({ ...noConflicts, tutor: [{ sessionId: "x", title: "Busy" }] });
    m(prisma.workMark.updateMany).mockResolvedValue({ count: 2 });
    const res = await handover(req({ sessionsTo: "t2", markingTo: "a1" }), ctx("t1"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ moved: { sessions: 1, marking: 2 }, skipped: [{ id: "s2", title: "Maths Wed", startTime: upcoming[1].startTime.toISOString() }] });
    expect(m(prisma.session.update).mock.calls).toEqual([[{ where: { id: "s1" }, data: { tutorId: "t2" } }]]);
    expect(m(prisma.workMark.updateMany).mock.calls[0][0]).toEqual({ where: { markerId: "t1", centreId: "c1", status: "DRAFT" }, data: { markerId: "a1" } });
    expect(findConflicts).toHaveBeenCalledWith(prisma, "c1", expect.objectContaining({ tutorId: "t2", excludeSessionId: "s1" }));
    expect(auditUpdate).toHaveBeenCalledTimes(1);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });
  it("negative: a colleague in another centre, deactivated, a parent, or the same person is refused", async () => {
    as("CENTER_ADMIN");
    for (const other of [staff({ id: "t2", centerId: "c2" }), staff({ id: "t2", deactivatedAt: NOW }), staff({ id: "t2", role: "PARENT" })]) {
      m(prisma.user.findUnique).mockImplementation(async ({ where }: { where: { id: string } }) => (where.id === "t1" ? staff() : other));
      expect((await handover(req({ sessionsTo: "t2" }), ctx("t1"))).status).toBe(400);
    }
    m(prisma.user.findUnique).mockResolvedValue(staff());
    expect((await handover(req({ sessionsTo: "t1" }), ctx("t1"))).status).toBe(400);
    expect(prisma.session.update).not.toHaveBeenCalled();
  });
});

describe("approving a ROLE_CHANGE", () => {
  const request = (over: Record<string, unknown> = {}) => ({
    id: "ap1", type: "ROLE_CHANGE", status: "PENDING", centreId: "c1", requestedById: "boss", resourceType: "User", resourceId: "t1",
    metadata: { from: "TEACHER", to: "CENTER_SUPERVISOR", name: "Priya" }, expiresAt: new Date("2026-12-16T00:00:00Z"), ...over,
  });
  it("positive: another centre admin approves; the role changes only if it is still the old one; audited", async () => {
    as("CENTER_ADMIN", "admin2");
    m(prisma.approvalRequest.findUnique).mockResolvedValue(request());
    m(prisma.approvalRequest.updateMany).mockResolvedValue({ count: 1 });
    const res = await approve(req({}), ctx("ap1"));
    expect(res.status).toBe(200);
    expect(m(prisma.user.updateMany).mock.calls[0][0]).toEqual({ where: { id: "t1", centerId: "c1", role: "TEACHER", deactivatedAt: null }, data: { role: "CENTER_SUPERVISOR" } });
    // Review on #136: the flip checks expiry in the same write, and the move is in the same transaction.
    expect(m(prisma.approvalRequest.updateMany).mock.calls[0][0].where).toEqual({ id: "ap1", status: "PENDING", expiresAt: { gt: NOW } });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(auditUpdate).toHaveBeenCalledWith("admin2", "CENTER_ADMIN", "CENTER_ADMIN", "User", "t1", { role: "TEACHER" }, { role: "CENTER_SUPERVISOR" }, "c1", undefined);
  });
  it("negative: a supervisor or finance admin can't decide it; a move to centre admin needs a super admin", async () => {
    m(prisma.approvalRequest.findUnique).mockResolvedValue(request());
    as("CENTER_SUPERVISOR", "sup");
    expect((await approve(req({}), ctx("ap1"))).status).toBe(403);
    as("FINANCE_ADMIN", "fin");
    expect((await approve(req({}), ctx("ap1"))).status).toBe(403);
    m(prisma.approvalRequest.findUnique).mockResolvedValue(request({ metadata: { from: "CENTER_SUPERVISOR", to: "CENTER_ADMIN", name: "Priya" } }));
    as("CENTER_ADMIN", "admin2");
    expect((await approve(req({}), ctx("ap1"))).status).toBe(403);
    expect(prisma.approvalRequest.updateMany).not.toHaveBeenCalled();
    expect(prisma.user.updateMany).not.toHaveBeenCalled();
  });
});
