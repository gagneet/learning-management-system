// @featuretrace:people — AUD-security-10: the super admin's password reset: a set-password link for someone who has a password,
// shown once to the super admin, older links cancelled, audited, the person told in the app.
// Layer: test
// Data flow: tests → POST /api/v1/people/[id]/reset (global: super admin only)
// Related: app/api/v1/people/[id]/reset/route.ts, lib/notifications.ts (PASSWORD_RESET_ISSUED)
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate } from "@/lib/audit";
import { notify } from "@/lib/notifications-db";
import { createNotification } from "@/lib/notifications";
import { hashToken, INVITE_DAYS } from "@/lib/invitations";
import { POST as reset } from "@/app/api/v1/people/[id]/reset/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn() }));
vi.mock("@/lib/notifications-db", () => ({ notify: vi.fn(async () => 1) }));
vi.mock("@/lib/prisma", () => {
  const p = {
    user: { findUnique: vi.fn() },
    invitation: { create: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
    $transaction: vi.fn(),
  };
  p.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(p));
  return { prisma: p };
});

const m = <T>(fn: T) => fn as unknown as Mock;
const NOW = new Date("2026-12-11T01:00:00Z");
const as = (role: string, id = "sa1", centerId = "c1") => m(auth).mockResolvedValue({ user: { id, name: "Pat Admin", email: `${id}@x`, role, centerId } });
const post = (id = "p1") =>
  reset(new NextRequest("http://localhost/api", { method: "POST", body: "{}", headers: { "x-real-ip": "203.0.113.9" } }), { params: Promise.resolve({ id }) });
const person = (over: Record<string, unknown> = {}) => ({ id: "p1", role: "PARENT", centerId: "c2", name: "Ann Lee", email: "ann@b.co", deactivatedAt: null, passwordChangedAt: NOW, ...over });

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  m(prisma.invitation.create).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "inv1", ...data }));
  m(prisma.invitation.updateMany).mockResolvedValue({ count: 1 });
  m(prisma.invitation.findFirst).mockResolvedValue(null);
  vi.stubEnv("EMAIL_SERVER_HOST", "");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("POST /api/v1/people/[id]/reset (AUD-security-10)", () => {
  it("positive: a super admin gets the link once (any centre, email off); older links cancelled; audited; the person told", async () => {
    as("SUPER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValue(person());
    const res = await post();
    expect(res.status).toBe(201);
    const { data } = await res.json();
    const token = String(data.link).split("/invite/")[1];
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    // Only the hash is stored, in the same Invitation table as invites.
    const created = m(prisma.invitation.create).mock.calls[0][0].data;
    expect(created).toMatchObject({ userId: "p1", centreId: "c2", tokenHash: hashToken(token), createdById: "sa1" });
    expect(JSON.stringify(created)).not.toContain(token);
    expect(created.expiresAt).toEqual(new Date(NOW.getTime() + INVITE_DAYS * 86_400_000));
    expect(m(prisma.invitation.updateMany).mock.calls[0][0]).toEqual({ where: { userId: "p1", usedAt: null, expiresAt: { gt: NOW } }, data: { expiresAt: NOW } });
    // Who, for whom, from where; never the token.
    expect(auditCreate).toHaveBeenCalledWith("sa1", "Pat Admin", "SUPER_ADMIN", "Invitation", "inv1", { userId: "p1", expiresAt: created.expiresAt, superAdminReset: true }, "c2", "203.0.113.9");
    expect(JSON.stringify(m(auditCreate).mock.calls)).not.toContain(token);
    expect(m(notify).mock.calls[0].slice(0, 2)).toEqual(["PASSWORD_RESET_ISSUED", "p1"]);
    const n = createNotification("PASSWORD_RESET_ISSUED", "p1", m(notify).mock.calls[0][2]);
    expect(n.message).toMatch(/platform administrator/);
    expect(n.link).toBe("/dashboard/profile");
  });
  it("negative: a supervisor, centre admin or anyone below super admin is refused (403), nothing issued", async () => {
    for (const role of ["CENTER_SUPERVISOR", "CENTER_ADMIN", "FINANCE_ADMIN", "TEACHER", "PARENT"]) {
      as(role, "x1", "c2");
      m(prisma.user.findUnique).mockResolvedValue(person());
      expect((await post()).status).toBe(403);
    }
    m(auth).mockResolvedValue(null);
    expect((await post()).status).toBe(401);
    expect(prisma.invitation.create).not.toHaveBeenCalled();
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });
  it("negative: unknown person 404; someone who never set a password gets an invitation instead (409)", async () => {
    as("SUPER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValue(null);
    expect((await post()).status).toBe(404);
    m(prisma.user.findUnique).mockResolvedValue(person({ passwordChangedAt: null }));
    expect((await post()).status).toBe(409);
    expect(prisma.invitation.create).not.toHaveBeenCalled();
  });
  it("edge: a deactivated person is refused; a super admin can't reset their own or another super admin's account", async () => {
    as("SUPER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValue(person({ deactivatedAt: NOW }));
    expect((await post()).status).toBe(409);
    m(prisma.user.findUnique).mockResolvedValue(person({ id: "sa1", role: "SUPER_ADMIN" }));
    expect((await post("sa1")).status).toBe(403);
    m(prisma.user.findUnique).mockResolvedValue(person({ id: "sa2", role: "SUPER_ADMIN" }));
    expect((await post("sa2")).status).toBe(403);
    expect(prisma.invitation.create).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });
});
