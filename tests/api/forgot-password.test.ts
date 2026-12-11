// @featuretrace:forgot-password — OPS-11: "Forgot password?" — same answer for every address, work after the response,
// rate limits from stored rows, a 30-minute single-use link through the invitation machinery, other sessions end.
// Layer: test
// Data flow: tests → POST /api/auth/forgot-password · issuePasswordReset · POST /api/invitations/accept · passwordChangedSince (global)
import type { Mock } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auditCreate, auditUpdate } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { hashToken, newInviteToken } from "@/lib/invitations";
import { passwordChangedSince } from "@/lib/people";
import { FORGOT_SENT, RESET_MINUTES, forgotPasswordEnabled } from "@/lib/password-reset";
import { POST as forgot } from "@/app/api/auth/forgot-password/route";
import { POST as accept } from "@/app/api/invitations/accept/route";
import LoginPage from "@/app/login/page";
import ForgotPasswordPage from "@/app/forgot-password/page";

const pending: (() => unknown)[] = [];
vi.mock("next/server", async (orig) => ({ ...(await orig<object>()), after: (fn: () => unknown) => void pending.push(fn) }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(async () => true) }));
vi.mock("@/lib/auth", () => ({ auth: async () => null, signOut: vi.fn() })); // WEB-9: /login rendered signed out
vi.mock("@/lib/prisma", () => {
  const p = {
    user: { findUnique: vi.fn(), update: vi.fn() },
    invitation: { create: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
    passwordResetRequest: { count: vi.fn(), create: vi.fn(), deleteMany: vi.fn() },
    $transaction: vi.fn(),
  };
  p.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn(p));
  return { prisma: p };
});

const m = <T>(fn: T) => fn as unknown as Mock;
const NOW = new Date("2026-12-10T01:00:00Z");
const HOUR_AGO = new Date(NOW.getTime() - 3_600_000);
const ann = (over: Record<string, unknown> = {}) => ({ id: "u1", name: "Ann Lee", email: "ann@b.co", role: "PARENT", centerId: "c1", deactivatedAt: null, ...over });
const req = (body: unknown, headers: Record<string, string> = { "x-real-ip": "203.0.113.7" }) =>
  new NextRequest("https://lms.test/api/auth/forgot-password", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers });
const runAfter = async () => {
  while (pending.length) await pending.shift()!();
};
/** Status and body of one request, with its after() work run. */
const ask = async (body: unknown, headers?: Record<string, string>) => {
  const res = await forgot(req(body, headers));
  const out = { status: res.status, body: await res.text() };
  await runAfter();
  return out;
};
const counts = (ip: number, address: number) =>
  m(prisma.passwordResetRequest.count).mockImplementation(async ({ where }: { where: { userId?: string } }) => ("userId" in where ? address : ip));

beforeEach(() => {
  vi.clearAllMocks();
  pending.length = 0;
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  vi.stubEnv("EMAIL_SERVER_HOST", "smtp.test");
  vi.stubEnv("NEXTAUTH_URL", "https://app.example");
  counts(0, 0);
  m(prisma.invitation.create).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "inv1", ...data }));
  m(prisma.invitation.updateMany).mockResolvedValue({ count: 1 });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("edge: email not configured", () => {
  it("the route answers 404 and does nothing", async () => {
    vi.stubEnv("EMAIL_SERVER_HOST", "");
    expect(forgotPasswordEnabled()).toBe(false);
    vi.stubEnv("EMAIL_SERVER_HOST", "smtp.test");
    vi.stubEnv("NEXTAUTH_URL", "");
    expect(forgotPasswordEnabled()).toBe(false); // the link is never built from the Host header
    vi.stubEnv("EMAIL_SERVER_HOST", "");
    const res = await forgot(req({ email: "ann@b.co" }));
    expect(res.status).toBe(404);
    expect(pending).toHaveLength(0);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });
  it("/login shows no \"Forgot password?\" link, only \"ask your centre\"; /forgot-password is not found", async () => {
    vi.stubEnv("EMAIL_SERVER_HOST", "");
    const html = renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({}) }));
    expect(html).not.toContain("/forgot-password");
    expect(html).toContain("Ask your centre for a new sign-in link.");
    expect(() => ForgotPasswordPage()).toThrow();
  });
  it("with email set up, /login links to /forgot-password", async () => {
    const html = renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain('href="/forgot-password"');
    expect(html).toContain("Forgot password?");
  });
});

describe("POST /api/auth/forgot-password", () => {
  it("answers before any lookup: the response can't depend on the address", async () => {
    m(prisma.user.findUnique).mockResolvedValue(ann());
    const res = await forgot(req({ email: "ann@b.co" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ message: FORGOT_SENT });
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(prisma.passwordResetRequest.count).not.toHaveBeenCalled();
    expect(pending).toHaveLength(1);
  });

  it("positive: a known address gets one email with a 30-minute single-use link; older unused links stop working; audited without the token", async () => {
    m(prisma.user.findUnique).mockResolvedValue(ann());
    await ask({ email: " ann@b.co " });
    expect(m(prisma.user.findUnique).mock.calls[0][0].where).toEqual({ email: "ann@b.co" });
    // newest revokes older unused ones
    expect(m(prisma.invitation.updateMany).mock.calls[0][0]).toEqual({ where: { userId: "u1", usedAt: null, expiresAt: { gt: NOW } }, data: { expiresAt: NOW } });
    const data = m(prisma.invitation.create).mock.calls[0][0].data;
    expect(data).toMatchObject({ userId: "u1", centreId: "c1", createdById: "u1" });
    expect(data.expiresAt.getTime() - NOW.getTime()).toBe(RESET_MINUTES * 60_000);
    expect(RESET_MINUTES).toBe(30);
    expect(sendEmail).toHaveBeenCalledTimes(1);
    const mail = m(sendEmail).mock.calls[0][0];
    expect(mail.to).toBe("ann@b.co");
    expect(mail.text).toContain("https://app.example/invite/"); // from NEXTAUTH_URL, not the request's host (lms.test)
    const token = String(mail.text.match(/\/invite\/([A-Za-z0-9_-]{43})/)?.[1]);
    expect(hashToken(token)).toBe(data.tokenHash); // only the hash is stored
    expect(JSON.stringify(m(auditCreate).mock.calls)).not.toContain(token);
    expect(m(auditCreate).mock.calls[0]).toEqual(expect.arrayContaining(["u1", "Invitation", "inv1", "c1", "203.0.113.7"]));
    expect(m(prisma.passwordResetRequest.create).mock.calls[0][0]).toEqual({ data: { userId: "u1", ipAddress: "203.0.113.7" } });
  });

  it("negative: unknown, deactivated, address-limited and IP-limited requests get the identical answer and send nothing", async () => {
    m(prisma.user.findUnique).mockResolvedValue(ann());
    const known = await ask({ email: "ann@b.co" });
    vi.clearAllMocks();
    counts(0, 0);

    const cases: [string, () => void][] = [
      ["unknown", () => m(prisma.user.findUnique).mockResolvedValue(null)],
      ["deactivated", () => m(prisma.user.findUnique).mockResolvedValue(ann({ deactivatedAt: new Date("2026-12-01") }))],
      ["address limit (3 an hour)", () => { m(prisma.user.findUnique).mockResolvedValue(ann()); counts(0, 3); }],
      ["IP limit (10 an hour)", () => { m(prisma.user.findUnique).mockResolvedValue(ann()); counts(10, 0); }],
    ];
    for (const [, setup] of cases) {
      setup();
      expect(await ask({ email: "ann@b.co" })).toEqual(known);
    }
    expect(sendEmail).not.toHaveBeenCalled();
    expect(prisma.invitation.create).not.toHaveBeenCalled();
    expect(prisma.invitation.updateMany).not.toHaveBeenCalled();
    // every request is recorded (that's what the limits count), and none keeps the address
    expect(prisma.passwordResetRequest.create).toHaveBeenCalledTimes(4);
    expect(JSON.stringify(m(prisma.passwordResetRequest.create).mock.calls)).not.toContain("ann@b.co");
    expect(m(prisma.passwordResetRequest.create).mock.calls[0][0]).toEqual({ data: { userId: null, ipAddress: "203.0.113.7" } });
  });

  it("negative: an unknown address leaves no audit row and no address anywhere", async () => {
    m(prisma.user.findUnique).mockResolvedValue(null);
    await ask({ email: "nobody@b.co" });
    expect(auditCreate).not.toHaveBeenCalled();
    expect(JSON.stringify(m(prisma.passwordResetRequest.create).mock.calls)).not.toContain("nobody");
  });

  it("the limits count the last hour from stored rows: per address 3, per IP 10 (proxy-set IP, never X-Forwarded-For)", async () => {
    m(prisma.user.findUnique).mockResolvedValue(ann());
    counts(9, 2); // just under both
    await ask({ email: "ann@b.co" }, { "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" });
    expect(sendEmail).toHaveBeenCalledTimes(1);
    const wheres = m(prisma.passwordResetRequest.count).mock.calls.map((c) => c[0].where);
    expect(wheres).toContainEqual({ ipAddress: "203.0.113.7", createdAt: { gt: HOUR_AGO } });
    expect(wheres).toContainEqual({ userId: "u1", createdAt: { gt: HOUR_AGO } });
    expect(JSON.stringify(wheres)).not.toContain("198.51.100.1");
  });

  it("edge: requests with no proxy-set IP share one bucket (fail closed), and old rows are cleared", async () => {
    m(prisma.user.findUnique).mockResolvedValue(null);
    await ask({ email: "x@b.co" }, {});
    const wheres = m(prisma.passwordResetRequest.count).mock.calls.map((c) => c[0].where);
    expect(wheres).toContainEqual({ ipAddress: null, createdAt: { gt: HOUR_AGO } });
    expect(m(prisma.passwordResetRequest.deleteMany).mock.calls[0][0]).toEqual({ where: { createdAt: { lt: new Date(NOW.getTime() - 86_400_000) } } });
  });

  it("edge: a malformed body gets the same answer and does no work", async () => {
    m(prisma.user.findUnique).mockResolvedValue(ann());
    const known = await ask({ email: "ann@b.co" });
    vi.clearAllMocks();
    for (const body of ["not json", {}, { email: 42 }, { email: "a\r\nb@x.co" }, { email: `${"a".repeat(300)}@b.co` }]) {
      expect(await ask(body)).toEqual(known);
    }
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("edge: two requests → the second revokes the first (only the newest link works)", async () => {
    m(prisma.user.findUnique).mockResolvedValue(ann());
    await ask({ email: "ann@b.co" });
    await ask({ email: "ann@b.co" });
    expect(prisma.invitation.updateMany).toHaveBeenCalledTimes(2);
    const [first, second] = m(prisma.invitation.create).mock.calls.map((c) => c[0].data.tokenHash);
    expect(first).not.toBe(second);
    expect(m(prisma.invitation.updateMany).mock.calls[1][0].where).toMatchObject({ userId: "u1", usedAt: null });
  });
});

describe("setting the password from a reset link", () => {
  const { token } = newInviteToken();
  const row = (over: Record<string, unknown> = {}) => ({
    id: "inv1", userId: "u1", centreId: "c1", createdById: "u1", expiresAt: new Date(NOW.getTime() + 30 * 60_000), usedAt: null,
    user: { name: "Ann Lee", email: "ann@b.co", role: "PARENT", deactivatedAt: null }, ...over,
  });

  it("positive: consumes the token, stamps passwordChangedAt (other sessions end) and audits it as a forgot-password set", async () => {
    m(prisma.invitation.findUnique).mockResolvedValue(row());
    expect((await accept(req({ token, password: "a long enough phrase" }))).status).toBe(200);
    expect(m(prisma.invitation.updateMany).mock.calls[0][0]).toMatchObject({ where: { id: "inv1", usedAt: null }, data: { usedAt: NOW } });
    expect(m(prisma.user.update).mock.calls[0][0].data.passwordChangedAt).toEqual(NOW);
    expect(JSON.stringify(m(auditUpdate).mock.calls[0])).toContain("forgot-password");
  });

  it("negative: an expired (31 minutes on), used or revoked link is refused", async () => {
    for (const r of [row({ expiresAt: new Date(NOW.getTime() - 60_000) }), row({ usedAt: NOW })]) {
      m(prisma.invitation.findUnique).mockResolvedValue(r);
      expect((await accept(req({ token, password: "a long enough phrase" }))).status).toBe(410);
    }
    // revoked = its expiresAt was set to the moment the newer link was issued
    m(prisma.invitation.findUnique).mockResolvedValue(row({ expiresAt: NOW }));
    expect((await accept(req({ token, password: "a long enough phrase" }))).status).toBe(410);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});

describe("passwordChangedSince (session refresh)", () => {
  it("a session signed in before the password was set ends; one signed in after stays", () => {
    const changed = new Date("2026-12-10T01:00:00Z");
    expect(passwordChangedSince({ passwordChangedAt: changed }, changed.getTime() - 1)).toBe(true);
    expect(passwordChangedSince({ passwordChangedAt: changed }, undefined)).toBe(true); // tokens from before this release
    expect(passwordChangedSince({ passwordChangedAt: changed }, changed.getTime() + 1)).toBe(false);
    expect(passwordChangedSince({ passwordChangedAt: null }, undefined)).toBe(false);
  });
});
