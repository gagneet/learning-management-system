// @featuretrace:centre-privacy — Centre decides whether parents can read their child's help requests (default: no).
// Layer: test
// Related: lib/centre-privacy.ts, app/api/academic/help-requests/route.ts, app/api/academic/help-requests/[id]/route.ts,
//          app/api/academic/centre-settings/privacy/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { DEFAULT_PRIVACY_SETTINGS, parsePrivacySettingsInput, readPrivacySettings } from "@/lib/centre-privacy";
import { GET as list } from "@/app/api/academic/help-requests/route";
import { GET as one } from "@/app/api/academic/help-requests/[id]/route";
import { GET as getPrivacy, PUT as putPrivacy } from "@/app/api/academic/centre-settings/privacy/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn(), auditCreate: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findMany: vi.fn(), findUnique: vi.fn(), count: vi.fn() },
    helpRequest: { findMany: vi.fn(), findUnique: vi.fn(), count: vi.fn() },
    center: { findUnique: vi.fn(), update: vi.fn() },
  },
}));

const m = <T>(fn: T) => fn as unknown as Mock;
const parent = { user: { id: "p1", name: "Pat", role: "PARENT", centerId: "c1" } };
const admin = { user: { id: "a1", name: "Admin", role: "CENTER_ADMIN", centerId: "c1" } };
const req = (url: string, init?: { method: string; body: string }) => new NextRequest(`http://localhost${url}`, init);
const getOne = () => one(req("/api/v1/help-requests/h1"), { params: Promise.resolve({ id: "h1" }) });
const shareWithParents = (on: boolean) => m(prisma.center.findUnique).mockResolvedValue({ settings: { privacy: { parentsSeeHelpRequests: on } } });

beforeEach(() => {
  vi.resetAllMocks();
  m(auth).mockResolvedValue(parent);
  m(prisma.center.findUnique).mockResolvedValue({ settings: null });
  m(prisma.user.findMany).mockResolvedValue([{ id: "s1" }]);
  m(prisma.user.count).mockResolvedValue(1); // canReadStudent: the parent's own child
  m(prisma.helpRequest.findMany).mockResolvedValue([]);
  m(prisma.helpRequest.count).mockResolvedValue(0);
  m(prisma.helpRequest.findUnique).mockResolvedValue({
    id: "h1", studentId: "s1", centreId: "c1", student: { id: "s1", centerId: "c1", parentId: "p1" },
  });
});

describe("readPrivacySettings / parsePrivacySettingsInput", () => {
  it("defaults to not sharing help requests with parents", () => {
    expect(DEFAULT_PRIVACY_SETTINGS).toEqual({ parentsSeeHelpRequests: false });
    for (const raw of [null, {}, { privacy: null }, { privacy: { parentsSeeHelpRequests: "yes" } }]) {
      expect(readPrivacySettings(raw)).toEqual({ parentsSeeHelpRequests: false });
    }
    expect(readPrivacySettings({ privacy: { parentsSeeHelpRequests: true } })).toEqual({ parentsSeeHelpRequests: true });
  });

  it("parse accepts only a boolean", () => {
    expect(parsePrivacySettingsInput({ parentsSeeHelpRequests: "true" }).ok).toBe(false);
    expect(parsePrivacySettingsInput({}).ok).toBe(false);
    expect(parsePrivacySettingsInput({ parentsSeeHelpRequests: true })).toEqual({ ok: true, value: { parentsSeeHelpRequests: true } });
  });
});

describe("parents and help requests", () => {
  it("default (off): the list is 403 and a single request is 404, with nothing read", async () => {
    expect((await list(req("/api/v1/help-requests"))).status).toBe(403);
    expect(prisma.helpRequest.findMany).not.toHaveBeenCalled();
    expect((await getOne()).status).toBe(404);
  });

  it("on: a parent can list and read their own child's requests", async () => {
    shareWithParents(true);
    expect((await list(req("/api/v1/help-requests"))).status).toBe(200);
    expect(m(prisma.helpRequest.findMany).mock.calls[0][0].where.studentId).toEqual({ in: ["s1"] });
    expect((await getOne()).status).toBe(200);
  });

  it("on: still 404 for another family's child (canReadStudent, AUD-simplify-7)", async () => {
    shareWithParents(true);
    m(prisma.helpRequest.findUnique).mockResolvedValue({
      id: "h1", studentId: "s9", centreId: "c1", student: { id: "s9", centerId: "c1", parentId: "other" },
    });
    m(prisma.user.count).mockResolvedValue(0);
    expect((await getOne()).status).toBe(404);
  });

  it("the single-request check uses the request's centre, not the parent's", async () => {
    shareWithParents(true);
    await getOne();
    expect(m(prisma.center.findUnique).mock.calls.at(-1)?.[0]).toMatchObject({ where: { id: "c1" } });
  });

  it("on: a parent only lists children in their own centre", async () => {
    shareWithParents(true);
    await list(req("/api/v1/help-requests"));
    expect(m(prisma.user.findMany).mock.calls[0][0].where).toEqual({ parentId: "p1", centerId: "c1" });
  });

  it("on: 404 for a request held by another centre, even for the parent's own child", async () => {
    shareWithParents(true);
    m(prisma.helpRequest.findUnique).mockResolvedValue({
      id: "h1", studentId: "s1", centreId: "c2", student: { id: "s1", centerId: "c2", parentId: "p1" },
    });
    expect((await getOne()).status).toBe(404);
  });

  it("staff and students are unaffected by the setting", async () => {
    m(auth).mockResolvedValue({ user: { id: "s1", name: "Ava", role: "STUDENT", centerId: "c1" } });
    expect((await list(req("/api/v1/help-requests"))).status).toBe(200);
    expect((await getOne()).status).toBe(200);
  });
});

describe("/api/academic/centre-settings/privacy", () => {
  const put = (body: unknown) => putPrivacy(req("/api/academic/centre-settings/privacy", { method: "PUT", body: JSON.stringify(body) }));

  it("GET returns the centre's setting; 401 signed out", async () => {
    m(auth).mockResolvedValueOnce(null);
    expect((await getPrivacy()).status).toBe(401);
    expect((await getPrivacy()).status).toBe(403); // parent: settings are for centre managers
    m(auth).mockResolvedValue(admin);
    expect(await (await getPrivacy()).json()).toEqual({ privacy: { parentsSeeHelpRequests: false } });
  });

  it("PUT: 403 for parents and tutors, 400 for a bad body, 403 for a centreId in the body", async () => {
    expect((await put({ parentsSeeHelpRequests: true })).status).toBe(403);
    m(auth).mockResolvedValue({ user: { ...admin.user, role: "TEACHER" } });
    expect((await put({ parentsSeeHelpRequests: true })).status).toBe(403);
    m(auth).mockResolvedValue(admin);
    expect((await put({ parentsSeeHelpRequests: 1 })).status).toBe(400);
    expect((await put({ parentsSeeHelpRequests: true, centerId: "x" })).status).toBe(403);
    expect(prisma.center.update).not.toHaveBeenCalled();
  });

  it("PUT saves into the session's centre, keeps other settings, and audits", async () => {
    m(auth).mockResolvedValue(admin);
    m(prisma.center.findUnique).mockResolvedValue({ settings: { tutoring: { maxGroupSize: 6 } } });
    expect((await put({ parentsSeeHelpRequests: true })).status).toBe(200);
    expect(prisma.center.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { settings: { tutoring: { maxGroupSize: 6 }, privacy: { parentsSeeHelpRequests: true } } },
    });
    expect(m(auditUpdate).mock.calls[0][7]).toBe("c1");
  });
});
