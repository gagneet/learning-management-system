// @featuretrace:session-close-settings — WF-3b: reopen window and wrap-up expiry, organisation default with a centre override.
// Layer: test
// Data flow: tests → lib/tutoring/close-settings.ts, GET/PUT platform-settings/session-close, GET/PUT centre-settings/session-close (global + centre-scoped)
// Related: lib/tutoring/close-settings.ts
//          app/api/academic/platform-settings/session-close/route.ts
//          app/api/academic/centre-settings/session-close/route.ts
import type { Mock } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import { hasPermission, Permissions } from "@/lib/rbac";
import {
  DEFAULT_CLOSE_SETTINGS,
  effectiveCloseSettings,
  parseCentreCloseInput,
  parseOrgCloseInput,
  readCentreOverride,
  readOrgCloseSettings,
} from "@/lib/tutoring/close-settings";
import { GET as getOrg, PUT as putOrg } from "@/app/api/academic/platform-settings/session-close/route";
import { GET as getCentre, PUT as putCentre } from "@/app/api/academic/centre-settings/session-close/route";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    platformSetting: { findUnique: vi.fn(), upsert: vi.fn() },
    center: { findUnique: vi.fn(), update: vi.fn() },
  },
}));

const db = prisma as unknown as {
  platformSetting: Record<"findUnique" | "upsert", Mock>;
  center: Record<"findUnique" | "update", Mock>;
};
const as = (role: string, centerId = "c1") => (auth as Mock).mockResolvedValue({ user: { id: "u1", role, centerId, name: "U" } });
const put = (url: string, body: unknown) => new NextRequest(url, { method: "PUT", body: JSON.stringify(body) });

beforeEach(() => {
  vi.clearAllMocks();
  db.platformSetting.findUnique.mockResolvedValue(null);
  db.center.findUnique.mockResolvedValue({ settings: { other: 1 } });
});

describe("reading the settings", () => {
  it("defaults to a 5 minute reopen window and 7 days for the wrap-up", () => {
    expect(DEFAULT_CLOSE_SETTINGS).toEqual({ reopenMinutes: 5, wrapUpDays: 7 });
    expect(readOrgCloseSettings(null)).toEqual(DEFAULT_CLOSE_SETTINGS);
    expect(readOrgCloseSettings({ reopenMinutes: "x", wrapUpDays: 99 })).toEqual(DEFAULT_CLOSE_SETTINGS);
    expect(readOrgCloseSettings({ reopenMinutes: 10, wrapUpDays: 3 })).toEqual({ reopenMinutes: 10, wrapUpDays: 3 });
  });

  it("a centre override applies, but never above the organisation's value", () => {
    const org = { reopenMinutes: 5, wrapUpDays: 7 };
    expect(effectiveCloseSettings(org, readCentreOverride({ sessionClose: { reopenMinutes: 1 } }))).toEqual({ reopenMinutes: 1, wrapUpDays: 7 });
    // Edge: the organisation lowered its value after the centre saved a higher one.
    expect(effectiveCloseSettings({ reopenMinutes: 2, wrapUpDays: 7 }, { reopenMinutes: 4, wrapUpDays: 3 })).toEqual({ reopenMinutes: 2, wrapUpDays: 3 });
    expect(readCentreOverride(null)).toEqual({});
    expect(readCentreOverride({ sessionClose: { reopenMinutes: 0, wrapUpDays: "7" } })).toEqual({});
  });
});

describe("parsing an update", () => {
  it("organisation: both values, within the limits", () => {
    expect(parseOrgCloseInput({ reopenMinutes: 5, wrapUpDays: 7 })).toEqual({ ok: true, value: { reopenMinutes: 5, wrapUpDays: 7 } });
    expect(parseOrgCloseInput({ reopenMinutes: 0, wrapUpDays: 7 }).ok).toBe(false);
    expect(parseOrgCloseInput({ reopenMinutes: 61, wrapUpDays: 7 }).ok).toBe(false);
    expect(parseOrgCloseInput({ reopenMinutes: 5 }).ok).toBe(false);
    expect(parseOrgCloseInput({ reopenMinutes: 1.5, wrapUpDays: 7 }).ok).toBe(false);
  });

  it("centre: a value from 1 up to the organisation's, or null to use the organisation's", () => {
    const org = { reopenMinutes: 5, wrapUpDays: 7 };
    expect(parseCentreCloseInput({ reopenMinutes: 1, wrapUpDays: null }, org)).toEqual({ ok: true, value: { reopenMinutes: 1 } });
    expect(parseCentreCloseInput({ reopenMinutes: null, wrapUpDays: null }, org)).toEqual({ ok: true, value: {} });
    const above = parseCentreCloseInput({ reopenMinutes: 6, wrapUpDays: null }, org);
    expect(above.ok).toBe(false);
    expect(!above.ok && above.error).toMatch(/5/);
    expect(parseCentreCloseInput({ reopenMinutes: 0, wrapUpDays: null }, org).ok).toBe(false);
  });
});

describe("permission", () => {
  it("centre admins and supervisors may set their centre's value; tutors may not", () => {
    const s = (role: string) => ({ user: { id: "u", role, centerId: "c1" } }) as Parameters<typeof hasPermission>[0];
    expect(hasPermission(s("CENTER_ADMIN"), Permissions.SESSION_CLOSE_SETTINGS_MANAGE)).toBe(true);
    expect(hasPermission(s("CENTER_SUPERVISOR"), Permissions.SESSION_CLOSE_SETTINGS_MANAGE)).toBe(true);
    expect(hasPermission(s("TEACHER"), Permissions.SESSION_CLOSE_SETTINGS_MANAGE)).toBe(false);
  });
});

describe("organisation route", () => {
  it("only a super admin can read or change it", async () => {
    as("CENTER_ADMIN");
    expect((await getOrg()).status).toBe(403);
    expect((await putOrg(put("http://x", { reopenMinutes: 5, wrapUpDays: 7 }))).status).toBe(403);
    expect(db.platformSetting.upsert).not.toHaveBeenCalled();
  });

  it("super admin saves it, audited", async () => {
    as("SUPER_ADMIN");
    const res = await putOrg(put("http://x", { reopenMinutes: 10, wrapUpDays: 5 }));
    expect(res.status).toBe(200);
    expect(db.platformSetting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { key: "sessionClose" }, update: { value: { reopenMinutes: 10, wrapUpDays: 5 } } }),
    );
    expect(auditUpdate).toHaveBeenCalled();
  });

  it("refuses a value out of range", async () => {
    as("SUPER_ADMIN");
    expect((await putOrg(put("http://x", { reopenMinutes: 0, wrapUpDays: 5 }))).status).toBe(400);
  });
});

describe("centre route", () => {
  it("a tutor cannot change it", async () => {
    as("TEACHER");
    expect((await putCentre(put("http://x", { reopenMinutes: 1, wrapUpDays: null }))).status).toBe(403);
  });

  it("a supervisor overrides the reopen window to 1 minute, keeping the other settings", async () => {
    as("CENTER_SUPERVISOR");
    const res = await putCentre(put("http://x", { reopenMinutes: 1, wrapUpDays: null }));
    expect(res.status).toBe(200);
    expect(db.center.update).toHaveBeenCalledWith({ where: { id: "c1" }, data: { settings: { other: 1, sessionClose: { reopenMinutes: 1 } } } });
    expect(await res.json()).toMatchObject({ effective: { reopenMinutes: 1, wrapUpDays: 7 } });
    expect(auditUpdate).toHaveBeenCalled();
  });

  it("null clears an earlier override: the centre's sessionClose is replaced, not merged", async () => {
    as("CENTER_ADMIN");
    db.center.findUnique.mockResolvedValue({ settings: { other: 1, sessionClose: { reopenMinutes: 1, wrapUpDays: 2 } } });
    const res = await putCentre(put("http://x", { reopenMinutes: null, wrapUpDays: 3 }));
    expect(db.center.update).toHaveBeenCalledWith({ where: { id: "c1" }, data: { settings: { other: 1, sessionClose: { wrapUpDays: 3 } } } });
    expect(await res.json()).toMatchObject({ effective: { reopenMinutes: 5, wrapUpDays: 3 } });
  });

  it("refuses a value above the organisation's", async () => {
    as("CENTER_SUPERVISOR");
    db.platformSetting.findUnique.mockResolvedValue({ value: { reopenMinutes: 5, wrapUpDays: 7 } });
    expect((await putCentre(put("http://x", { reopenMinutes: 10, wrapUpDays: null }))).status).toBe(400);
    expect(db.center.update).not.toHaveBeenCalled();
  });

  it("refuses a centreId in the body", async () => {
    as("CENTER_ADMIN");
    expect((await putCentre(put("http://x", { reopenMinutes: 1, wrapUpDays: null, centreId: "c2" }))).status).toBe(403);
  });

  it("GET returns the organisation value, the override and the result", async () => {
    as("CENTER_ADMIN");
    db.center.findUnique.mockResolvedValue({ settings: { sessionClose: { wrapUpDays: 2 } } });
    expect(await (await getCentre()).json()).toEqual({
      organisation: { reopenMinutes: 5, wrapUpDays: 7 },
      override: { wrapUpDays: 2 },
      effective: { reopenMinutes: 5, wrapUpDays: 2 },
    });
  });
});
