// @featuretrace:list-toolkit — UX-7a where-builders: scope can't be widened by ?q=, filters whitelist, overdue rule.
// Layer: test
// Related: lib/list-specs.ts, app/admin/users/page.tsx, app/dashboard/tutor/catchups/page.tsx
import { parseListParams } from "@/lib/list-params";
import { ADMIN_USERS_SPEC, TUTOR_CATCHUPS_SPEC, adminUsersWhere, tutorCatchupsWhere } from "@/lib/list-specs";

const now = new Date("2026-12-01T00:00:00Z");

describe("adminUsersWhere", () => {
  const admin = { role: "CENTER_ADMIN", centerId: "c1" };
  it("negative: a centre admin stays in their centre whatever q says", () => {
    const w = adminUsersWhere(admin, parseListParams({ q: "x", centerId: "c2" }, ADMIN_USERS_SPEC));
    expect(w.centerId).toBe("c1");
  });
  it("negative: an unknown role filter is ignored", () => {
    expect(adminUsersWhere(admin, parseListParams({ role: "GOD" }, ADMIN_USERS_SPEC)).role).toBeUndefined();
  });
  it("positive: q searches name or email, escaped; role filters", () => {
    const w = adminUsersWhere(admin, parseListParams({ q: "50%", role: "TEACHER" }, ADMIN_USERS_SPEC));
    expect(w.role).toBe("TEACHER");
    expect(JSON.stringify(w.OR)).toContain("50\\\\%");
  });
  it("edge: SUPER_ADMIN sees every centre", () => {
    expect(adminUsersWhere({ role: "SUPER_ADMIN", centerId: "c1" }, parseListParams({}, ADMIN_USERS_SPEC)).centerId).toBeUndefined();
  });
});

describe("tutorCatchupsWhere", () => {
  const w = (sp: Record<string, string>) => tutorCatchupsWhere("t1", parseListParams(sp, TUTOR_CATCHUPS_SPEC), now);
  it("negative: always this tutor's sessions only", () => {
    expect(w({ q: "a" }).session).toEqual({ tutorId: "t1" });
  });
  it("positive: open = not completed", () => {
    expect(w({ status: "open" }).status).toEqual({ not: "COMPLETED" });
  });
  it("positive: overdue = not completed and (marked OVERDUE or past due)", () => {
    const o = w({ status: "overdue" });
    expect(o.status).toEqual({ not: "COMPLETED" });
    expect(o.OR).toEqual([{ status: "OVERDUE" }, { dueDate: { lt: now } }]);
  });
  it("edge: no status → all; junk status → all", () => {
    expect(w({}).status).toBeUndefined();
    expect(w({ status: "nope" }).status).toBeUndefined();
  });
  it("q searches student name and session title", () => {
    expect(JSON.stringify(w({ q: "Sam" }).AND)).toContain("Sam");
  });
});

import { TRANSACTIONS_SPEC, paymentsWhere, refundsWhere } from "@/lib/list-specs";

describe("transactions (payments / refunds)", () => {
  const tp = (sp: Record<string, string>) => parseListParams(sp, TRANSACTIONS_SPEC);
  it("negative: always the viewer's centre", () => {
    expect(paymentsWhere("c1", tp({ q: "x" }), "Australia/Sydney").centreId).toBe("c1");
    expect(refundsWhere("c1", tp({ q: "x" }), "Australia/Sydney").centreId).toBe("c1");
  });
  it("negative: junk method/status/dates are ignored", () => {
    const w = paymentsWhere("c1", tp({ method: "GOLD", from: "2026-13-01" }), "Australia/Sydney");
    expect(w.method).toBeUndefined();
    expect(w.paymentDate).toBeUndefined();
    expect(refundsWhere("c1", tp({ status: "MAYBE" }), "Australia/Sydney").status).toBeUndefined();
  });
  it("positive: method, refund status and an escaped search", () => {
    const w = paymentsWhere("c1", tp({ method: "CARD", q: "INV_1" }), "Australia/Sydney");
    expect(w.method).toBe("CARD");
    expect(JSON.stringify(w.OR)).toContain("INV\\\\_1");
    expect(refundsWhere("c1", tp({ status: "PENDING" }), "Australia/Sydney").status).toBe("PENDING");
  });
  it("edge: a one-day range covers that whole centre-local day", () => {
    const d = paymentsWhere("c1", tp({ from: "2026-12-01", to: "2026-12-01" }), "Australia/Sydney").paymentDate as { gte: Date; lt: Date };
    expect(d.gte.toISOString()).toBe("2026-11-30T13:00:00.000Z"); // midnight AEDT
    expect(d.lt.getTime() - d.gte.getTime()).toBe(24 * 3600 * 1000);
  });
});

import { APPROVALS_SPEC, approvalsWhere } from "@/lib/list-specs";

describe("approvalsWhere", () => {
  const w = (sp: Record<string, string>) => approvalsWhere("c1", parseListParams(sp, APPROVALS_SPEC));
  it("negative: centre-scoped; junk status → PENDING; junk type ignored", () => {
    const x = w({ status: "ALL", type: "BRIBE", centreId: "c2" });
    expect(x.centreId).toBe("c1");
    expect(x.status).toBe("PENDING");
    expect(x.type).toBeUndefined();
  });
  it("positive: status tab, type and an escaped search on requester or resource", () => {
    const x = w({ status: "APPROVED", type: "REFUND", q: "a%" });
    expect(x).toMatchObject({ status: "APPROVED", type: "REFUND" });
    expect(JSON.stringify(x.OR)).toContain("a\\\\%");
  });
});

import { INVOICES_SPEC, invoicesWhere } from "@/lib/list-specs";

describe("invoicesWhere", () => {
  const w = (sp: Record<string, string>) => invoicesWhere("c1", parseListParams(sp, INVOICES_SPEC));
  it("negative: centre-scoped; junk status ignored", () => {
    expect(w({ status: "LOST" })).toEqual({ centreId: "c1" });
  });
  it("positive: status and escaped search on number or student", () => {
    const x = w({ status: "OVERDUE", q: "INV_" });
    expect(x.status).toBe("OVERDUE");
    expect(JSON.stringify(x.OR)).toContain("INV\\\\_");
    expect(JSON.stringify(x.OR)).toContain("studentAccount");
  });
});
