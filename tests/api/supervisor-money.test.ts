// @featuretrace:supervisor-money — D5: supervisors see money only when the centre turns it on, and then can open every money page it links to.
// Layer: test
// Data flow: Center.settings → canViewCentreMoney / PUT supervisor-money → pages and nav (centre-scoped)
// Related: lib/supervisor-money.ts, app/api/academic/centre-settings/supervisor-money/route.ts, components/shell/nav-items.ts
import type { Mock } from "vitest";
import type { Session } from "next-auth";
import { NextRequest } from "next/server";
import { canViewCentreMoney, parseSupervisorMoneyInput, readSupervisorMoney } from "@/lib/supervisor-money";
import { shellNavItems } from "@/components/shell/nav-items";
import { prisma } from "@/lib/prisma";
import { auth as authFn } from "@/lib/auth";
import { GET, PUT } from "@/app/api/academic/centre-settings/supervisor-money/route";

vi.mock("@/lib/prisma", () => ({ prisma: { center: { findUnique: vi.fn(), update: vi.fn() } } }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));
const findCentre = prisma.center.findUnique as unknown as Mock;
const auth = authFn as unknown as Mock;
const s = (role: string, centerId = "c1") => ({ user: { id: "u", name: "U", role, centerId } }) as unknown as Session;

describe("readSupervisorMoney", () => {
  it("off by default (D5) and for anything that isn't true", () => {
    expect(readSupervisorMoney(null)).toBe(false);
    expect(readSupervisorMoney({})).toBe(false);
    expect(readSupervisorMoney({ supervisorCanSeeMoney: "yes" })).toBe(false);
    expect(readSupervisorMoney({ supervisorCanSeeMoney: true })).toBe(true);
  });
  it("parses only { supervisorCanSeeMoney: boolean }", () => {
    expect(parseSupervisorMoneyInput({ supervisorCanSeeMoney: true })).toEqual({ ok: true, value: true });
    expect(parseSupervisorMoneyInput({ supervisorCanSeeMoney: 1 }).ok).toBe(false);
    expect(parseSupervisorMoneyInput(null).ok).toBe(false);
  });
});

describe("canViewCentreMoney", () => {
  beforeEach(() => findCentre.mockReset());
  it("finance roles always; no settings lookup", async () => {
    expect(await canViewCentreMoney(s("CENTER_ADMIN"))).toBe(true);
    expect(await canViewCentreMoney(s("FINANCE_ADMIN"))).toBe(true);
    expect(findCentre).not.toHaveBeenCalled();
  });
  it("a supervisor only when their own centre has it on", async () => {
    findCentre.mockResolvedValueOnce({ settings: { supervisorCanSeeMoney: true } });
    expect(await canViewCentreMoney(s("CENTER_SUPERVISOR"))).toBe(true);
    expect(findCentre).toHaveBeenLastCalledWith(expect.objectContaining({ where: { id: "c1" } }));
    findCentre.mockResolvedValueOnce({ settings: {} });
    expect(await canViewCentreMoney(s("CENTER_SUPERVISOR"))).toBe(false);
  });
  it("never teachers, parents, students or assessors, whatever the setting", async () => {
    findCentre.mockResolvedValue({ settings: { supervisorCanSeeMoney: true } });
    for (const role of ["TEACHER", "PARENT", "STUDENT", "ASSESSOR"]) expect(await canViewCentreMoney(s(role)), role).toBe(false);
    expect(await canViewCentreMoney(null)).toBe(false);
  });
});

describe("shell nav extras", () => {
  const titles = (u: Parameters<typeof shellNavItems>[0]) => shellNavItems(u).map((n) => n.title);
  it("a supervisor with money on gets Fees & Invoices and Transactions; off, neither", () => {
    expect(titles({ role: "CENTER_SUPERVISOR", supervisorMoney: true })).toEqual(expect.arrayContaining(["Fees & Invoices", "Transactions"]));
    expect(titles({ role: "CENTER_SUPERVISOR" })).not.toContain("Fees & Invoices");
    expect(titles({ role: "CENTER_SUPERVISOR" })).not.toContain("Transactions");
  });
  it("a tutor with a live session gets 'Live session' right after Home, marked LIVE", () => {
    const items = shellNavItems({ role: "TEACHER", liveSession: { href: "/dashboard/tutor/sessions/x/live", title: "Room 2" } });
    expect(items[1]).toMatchObject({ title: "Live session", href: "/dashboard/tutor/sessions/x/live", badge: "LIVE", primary: true });
    expect(titles({ role: "TEACHER" })).not.toContain("Live session");
  });
});

describe("/api/academic/centre-settings/supervisor-money", () => {
  const put = (body: unknown) => PUT(new NextRequest("http://x/api", { method: "PUT", body: JSON.stringify(body) }));
  it("only centre-settings managers; a supervisor can't switch it on for themselves", async () => {
    auth.mockResolvedValueOnce(s("CENTER_SUPERVISOR"));
    expect((await put({ supervisorCanSeeMoney: true })).status).toBe(403);
    auth.mockResolvedValueOnce(s("CENTER_SUPERVISOR"));
    expect((await GET()).status).toBe(403);
  });
  it("saves into the session's centre, keeping other settings; refuses centreId in the body", async () => {
    findCentre.mockResolvedValue({ settings: { gamification: { enabled: true } } });
    auth.mockResolvedValueOnce(s("CENTER_ADMIN"));
    expect((await put({ supervisorCanSeeMoney: true, centreId: "c2" })).status).toBe(403); // tenancy violation (lib/tenancy)
    auth.mockResolvedValueOnce(s("CENTER_ADMIN"));
    const res = await put({ supervisorCanSeeMoney: true });
    expect(res.status).toBe(200);
    expect(prisma.center.update).toHaveBeenLastCalledWith({ where: { id: "c1" }, data: { settings: { gamification: { enabled: true }, supervisorCanSeeMoney: true } } });
    auth.mockResolvedValueOnce(s("CENTER_ADMIN"));
    expect((await put({ supervisorCanSeeMoney: "on" })).status).toBe(400);
  });
});
