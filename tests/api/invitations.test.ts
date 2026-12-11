// @featuretrace:people — R2-5c: invitation links set a first password (and are the reset): sha256 stored, 7 days, single-use.
// Layer: test
// Data flow: tests → newInviteToken · hashToken · passwordProblem (pure) · POST /api/v1/people/[id]/invite · POST /api/invitations/accept
//            · childrenAwaitingConsent (parent home card)
import { readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditCreate, auditUpdate } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { hashToken, INVITE_DAYS, newInviteToken, passwordProblem } from "@/lib/invitations";
import { childrenAwaitingConsent } from "@/lib/tutoring/consent";
import { POST as invite } from "@/app/api/v1/people/[id]/invite/route";
import { POST as accept } from "@/app/api/invitations/accept/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(async () => false) }));
vi.mock("@/lib/academic/route-helpers", async (orig) => ({ ...(await orig<object>()), centreTimezone: vi.fn(async () => "Australia/Sydney") }));
vi.mock("@/lib/prisma", () => {
  const p = {
    user: { findUnique: vi.fn(), update: vi.fn() },
    invitation: { create: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), updateMany: vi.fn() },
    $transaction: vi.fn(),
  };
  p.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(p));
  return { prisma: p };
});

const m = <T>(fn: T) => fn as unknown as Mock;
const NOW = new Date("2026-12-09T01:00:00Z");
const as = (role: string, id = "boss", centerId = "c1") => m(auth).mockResolvedValue({ user: { id, name: role, email: `${id}@x`, role, centerId } });
const req = (body: unknown) => new NextRequest("http://localhost/api", { method: "POST", body: JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const person = (over: Record<string, unknown> = {}) => ({ id: "p1", role: "PARENT", centerId: "c1", name: "Ann Lee", email: "ann@b.co", deactivatedAt: null, passwordChangedAt: null, ...over });

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  m(prisma.invitation.create).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "inv1", ...data }));
  m(prisma.invitation.updateMany).mockResolvedValue({ count: 1 });
  m(prisma.user.update).mockResolvedValue({ id: "p1" });
  m(prisma.invitation.findFirst).mockResolvedValue(null);
  vi.stubEnv("EMAIL_SERVER_HOST", "");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("invitation rules (pure)", () => {
  it("a token is 256 random bits; only its sha256 is stored", () => {
    const a = newInviteToken();
    const b = newInviteToken();
    expect(a.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a.token).not.toBe(b.token);
    expect(a.tokenHash).toBe(hashToken(a.token));
    expect(a.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(a.tokenHash).not.toContain(a.token);
  });
  it("password: at least 10 characters and not the email", () => {
    expect(passwordProblem("short", "ann@b.co")).toMatch(/10 characters/);
    expect(passwordProblem("Ann@B.co", "ann@b.co")).toMatch(/10 characters/);
    expect(passwordProblem(" ann@b.com.au ", "ann@b.com.au")).toMatch(/email/);
    expect(passwordProblem("a long enough phrase", "ann@b.co")).toBeNull();
  });
});

describe("POST /api/v1/people/[id]/invite", () => {
  it("positive: a fresh link, older unused ones expired, audited without the token; the link comes back when email isn't set up", async () => {
    as("CENTER_SUPERVISOR");
    m(prisma.user.findUnique).mockResolvedValue(person());
    const res = await invite(req({}), ctx("p1"));
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.data.emailed).toBe(false);
    const token = String(json.data.link).split("/invite/")[1];
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    // older unused links for the person stop working
    expect(m(prisma.invitation.updateMany).mock.calls[0][0]).toMatchObject({ where: { userId: "p1", usedAt: null }, data: { expiresAt: NOW } });
    const data = m(prisma.invitation.create).mock.calls[0][0].data;
    expect(data).toMatchObject({ userId: "p1", centreId: "c1", tokenHash: hashToken(token), createdById: "boss" });
    expect(data.expiresAt.getTime() - NOW.getTime()).toBe(INVITE_DAYS * 86_400_000);
    expect(JSON.stringify(data)).not.toContain(token);
    expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: "ann@b.co", text: expect.stringContaining(token) }));
    expect(JSON.stringify(m(auditCreate).mock.calls)).not.toContain(token);
    expect(auditCreate).toHaveBeenCalledWith("boss", "CENTER_SUPERVISOR", "CENTER_SUPERVISOR", "Invitation", "inv1", expect.objectContaining({ userId: "p1" }), "c1", undefined);
  });
  it("positive: when the email went out the link isn't shown to staff", async () => {
    as("CENTER_ADMIN");
    m(sendEmail).mockResolvedValueOnce(true);
    m(prisma.user.findUnique).mockResolvedValue(person());
    const json = await (await invite(req({}), ctx("p1"))).json();
    expect(json.data).toMatchObject({ emailed: true });
    expect(json.data.link).toBeUndefined();
  });
  it("positive: the reset — a second link replaces the first (the first is expired)", async () => {
    as("CENTER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValue(person());
    const one = (await (await invite(req({}), ctx("p1"))).json()).data.link;
    const two = (await (await invite(req({}), ctx("p1"))).json()).data.link;
    expect(one).not.toBe(two);
    expect(prisma.invitation.updateMany).toHaveBeenCalledTimes(2);
    expect(m(prisma.invitation.updateMany).mock.calls[1][0].where).toMatchObject({ userId: "p1", usedAt: null });
  });
  it("negative: a supervisor cannot invite a staff member; nobody invites another centre's person; a centre in the body is refused", async () => {
    as("CENTER_SUPERVISOR");
    m(prisma.user.findUnique).mockResolvedValue(person({ id: "t1", role: "TEACHER" }));
    expect((await invite(req({}), ctx("t1"))).status).toBe(403);
    as("CENTER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValue(person({ centerId: "c2" }));
    expect((await invite(req({}), ctx("p1"))).status).toBe(404);
    expect((await invite(req({ centerId: "c2" }), ctx("p1"))).status).toBe(400);
    as("TEACHER");
    expect((await invite(req({}), ctx("p1"))).status).toBe(403);
    expect(prisma.invitation.create).not.toHaveBeenCalled();
  });
  // A-M1: once someone has a password, a manager can't mint a usable link for their account.
  it("negative: a person who has set a password gets no link back, and nothing is issued while email is off", async () => {
    for (const [who, over, used] of [
      ["CENTER_SUPERVISOR", { passwordChangedAt: new Date("2026-12-01") }, null],
      ["CENTER_ADMIN", {}, { id: "old" }], // set from an invitation before passwordChangedAt existed
      ["CENTER_ADMIN", { id: "t1", role: "FINANCE_ADMIN", passwordChangedAt: new Date("2026-12-01") }, null],
    ] as const) {
      vi.clearAllMocks();
      as(who);
      m(prisma.user.findUnique).mockResolvedValue(person(over));
      m(prisma.invitation.findFirst).mockResolvedValue(used);
      const res = await invite(req({}), ctx("p1"));
      expect(res.status).toBe(409);
      const json = await res.json();
      expect(json.error).toMatch(/already has a password/);
      expect(json.error).toMatch(/Forgot password\?/);
      expect(JSON.stringify(json)).not.toContain("/invite/");
      expect(prisma.invitation.create).not.toHaveBeenCalled();
      expect(prisma.invitation.updateMany).not.toHaveBeenCalled();
      expect(sendEmail).not.toHaveBeenCalled();
    }
  });
  it("positive: with email on, a person who has a password gets a new link by email only, worded as a reset", async () => {
    vi.stubEnv("EMAIL_SERVER_HOST", "smtp.example");
    as("CENTER_SUPERVISOR");
    m(sendEmail).mockResolvedValueOnce(true);
    m(prisma.user.findUnique).mockResolvedValue(person({ passwordChangedAt: new Date("2026-12-01") }));
    const res = await invite(req({}), ctx("p1"));
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.data).toMatchObject({ emailed: true });
    expect(json.data.link).toBeUndefined();
    expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({ to: "ann@b.co", subject: "Set a new password for AetherLearn", text: expect.stringContaining("your password stays the same") }));
    expect(auditCreate).toHaveBeenCalledWith("boss", "CENTER_SUPERVISOR", "CENTER_SUPERVISOR", "Invitation", "inv1", expect.objectContaining({ userId: "p1", emailed: true, passwordSet: true }), "c1", undefined);
  });
  it("edge: email on but the send fails for a person with a password: the new link is cancelled, never returned", async () => {
    vi.stubEnv("EMAIL_SERVER_HOST", "smtp.example");
    as("CENTER_ADMIN");
    m(sendEmail).mockResolvedValueOnce(false);
    m(prisma.user.findUnique).mockResolvedValue(person({ passwordChangedAt: new Date("2026-12-01") }));
    const res = await invite(req({}), ctx("p1"));
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain("/invite/");
    expect(m(prisma.invitation.updateMany).mock.calls.at(-1)?.[0]).toMatchObject({ where: { id: "inv1", usedAt: null }, data: { expiresAt: NOW } });
    // One audit entry, written after the cancellation, says so.
    expect(auditCreate).toHaveBeenCalledOnce();
    expect(auditCreate).toHaveBeenCalledWith("boss", "CENTER_ADMIN", "CENTER_ADMIN", "Invitation", "inv1", expect.objectContaining({ emailed: false, passwordSet: true, cancelled: true, expiresAt: NOW }), "c1", undefined);
  });
  it("edge: a deactivated person gets no invitation", async () => {
    as("CENTER_ADMIN");
    m(prisma.user.findUnique).mockResolvedValue(person({ deactivatedAt: new Date("2026-11-01") }));
    expect((await invite(req({}), ctx("p1"))).status).toBe(409);
    expect(prisma.invitation.create).not.toHaveBeenCalled();
  });
});

describe("POST /api/invitations/accept", () => {
  const { token, tokenHash } = newInviteToken();
  const row = (over: Record<string, unknown> = {}) => ({
    id: "inv1", userId: "p1", centreId: "c1", expiresAt: new Date(NOW.getTime() + 86_400_000), usedAt: null,
    user: { name: "Ann Lee", email: "ann@b.co", role: "PARENT", deactivatedAt: null }, ...over,
  });

  it("positive: invite → accept: the password hash changes to one that verifies, usedAt is set (single-use, atomically)", async () => {
    m(prisma.invitation.findUnique).mockResolvedValue(row());
    const res = await accept(req({ token, password: "a long enough phrase" }));
    expect(res.status).toBe(200);
    expect(m(prisma.invitation.findUnique).mock.calls[0][0].where).toEqual({ tokenHash });
    expect(m(prisma.invitation.updateMany).mock.calls[0][0]).toMatchObject({ where: { id: "inv1", usedAt: null }, data: { usedAt: NOW } });
    const { data } = m(prisma.user.update).mock.calls[0][0];
    expect(await bcrypt.compare("a long enough phrase", data.password)).toBe(true);
    expect(JSON.stringify(m(auditUpdate).mock.calls)).not.toContain("a long enough phrase");
    expect(auditUpdate).toHaveBeenCalled();
  });
  it("negative: unknown, used and expired tokens get one calm message (410) and no detail", async () => {
    const msgs: string[] = [];
    for (const r of [null, row({ usedAt: new Date("2026-12-08") }), row({ expiresAt: new Date(NOW.getTime() - 1) })]) {
      m(prisma.invitation.findUnique).mockResolvedValue(r);
      const res = await accept(req({ token, password: "a long enough phrase" }));
      expect(res.status).toBe(410);
      msgs.push((await res.json()).error);
    }
    expect(new Set(msgs).size).toBe(1);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
  it("negative: accepting twice — the second loses the atomic claim and changes nothing", async () => {
    m(prisma.invitation.findUnique).mockResolvedValue(row());
    m(prisma.invitation.updateMany).mockResolvedValueOnce({ count: 0 });
    const res = await accept(req({ token, password: "a long enough phrase" }));
    expect(res.status).toBe(410);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
  it("negative: a weak password is refused before the link is used", async () => {
    m(prisma.invitation.findUnique).mockResolvedValue(row());
    const res = await accept(req({ token, password: "ann@b.co" }));
    expect(res.status).toBe(400);
    expect(prisma.invitation.updateMany).not.toHaveBeenCalled();
  });
  it("edge: a deactivated user's invitation is refused", async () => {
    m(prisma.invitation.findUnique).mockResolvedValue(row({ user: { name: "Ann", email: "ann@b.co", role: "PARENT", deactivatedAt: new Date("2026-12-01") } }));
    expect((await accept(req({ token, password: "a long enough phrase" }))).status).toBe(410);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
  it("the invite page and the accept route need no sign-in (proxy.ts only redirects to https)", () => {
    expect(readFileSync("proxy.ts", "utf8")).not.toMatch(/auth\(|getToken|\/login/);
    expect(readFileSync("app/api/invitations/accept/route.ts", "utf8")).not.toMatch(/\bauth\(\)/);
  });
});

describe("childrenAwaitingConsent (parent home card)", () => {
  it("a child with no decision for a kind the Permissions page asks is waiting; a refusal is a decision", async () => {
    const db = { guardianConsent: { findMany: vi.fn(async () => [
      { studentId: "k1", kind: "RECORDING" }, { studentId: "k1", kind: "WORK_PHOTOS" },
      { studentId: "k2", kind: "RECORDING" },
    ]) } };
    expect(await childrenAwaitingConsent(db as never, ["k1", "k2", "k3"])).toEqual(["k2", "k3"]);
    expect(await childrenAwaitingConsent(db as never, [])).toEqual([]);
  });
});
