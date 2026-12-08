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
  it("positive: overdue = not completed and (marked OVERDUE or due before today, the centre day the caller passes)", () => {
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
  const today = new Date("2026-12-01T13:00:00Z");
  const w = (sp: Record<string, string>) => invoicesWhere("c1", parseListParams(sp, INVOICES_SPEC), today);
  it("negative: centre-scoped; junk status ignored", () => {
    expect(w({ status: "LOST" })).toEqual({ centreId: "c1" });
  });
  it("positive: status and escaped search on number or student", () => {
    const x = w({ status: "OVERDUE", q: "INV_" });
    // R2-3: overdue by date, not a stored status
    expect(x).toMatchObject({ status: { in: ["SENT", "PARTIAL", "OVERDUE"] }, balance: { gt: 0 }, dueDate: { lt: today } });
    expect(w({ status: "SENT" }).status).toEqual({ in: ["SENT", "OVERDUE"] });
    expect(w({ status: "PAID" }).status).toBe("PAID");
    expect(JSON.stringify(x.OR)).toContain("INV\\\\_");
    expect(JSON.stringify(x.OR)).toContain("studentAccount");
  });
});

import { ADMIN_COURSES_SPEC, ADMIN_CLASSES_SPEC, adminCoursesWhere, adminClassesWhere } from "@/lib/list-specs";

describe("admin courses / classes", () => {
  const ca = { role: "CENTER_ADMIN", centerId: "c1" };
  const sa = { role: "SUPER_ADMIN", centerId: "c1" };
  it("negative: centre admins stay in their centre; junk status ignored", () => {
    const w = adminCoursesWhere(ca, parseListParams({ status: "GONE", centerId: "c2" }, ADMIN_COURSES_SPEC));
    expect(w).toEqual({ centerId: "c1" });
    expect(adminClassesWhere(ca, parseListParams({}, ADMIN_CLASSES_SPEC))).toEqual({ isActive: true, centreId: "c1" });
  });
  it("positive: status + escaped title search; class name or teacher search", () => {
    const w = adminCoursesWhere(ca, parseListParams({ status: "DRAFT", q: "100%" }, ADMIN_COURSES_SPEC));
    expect(w.status).toBe("DRAFT");
    expect(JSON.stringify(w.title)).toContain("100\\\\%");
    expect(JSON.stringify(adminClassesWhere(ca, parseListParams({ q: "Ann" }, ADMIN_CLASSES_SPEC)).OR)).toContain("teacher");
  });
  it("edge: SUPER_ADMIN is not centre-scoped", () => {
    expect(adminCoursesWhere(sa, parseListParams({}, ADMIN_COURSES_SPEC)).centerId).toBeUndefined();
    expect(adminClassesWhere(sa, parseListParams({}, ADMIN_CLASSES_SPEC)).centreId).toBeUndefined();
  });
});

import { LOGIN_LOGS_SPEC, loginLogsWhere } from "@/lib/list-specs";

describe("loginLogsWhere", () => {
  const w = (v: { role: string; centerId: string }, sp: Record<string, string>) => loginLogsWhere(v, parseListParams(sp, LOGIN_LOGS_SPEC));
  it("negative: centre admin scoped; junk result ignored", () => {
    expect(w({ role: "CENTER_ADMIN", centerId: "c1" }, { result: "maybe" })).toEqual({ centreId: "c1" });
  });
  it("positive: failed only + escaped search on email, name or IP", () => {
    const x = w({ role: "CENTER_ADMIN", centerId: "c1" }, { result: "failed", q: "10.0.0_" });
    expect(x.success).toBe(false);
    expect(JSON.stringify(x.OR)).toContain("ipAddress");
    expect(JSON.stringify(x.OR)).toContain("10.0.0\\\\_");
  });
  it("edge: SUPER_ADMIN unscoped", () => {
    expect(w({ role: "SUPER_ADMIN", centerId: "c1" }, { result: "success" })).toEqual({ success: true });
  });
});

import { CONTENT_SPEC, contentCoursesWhere, contentExercisesWhere } from "@/lib/list-specs";

describe("content library", () => {
  const cp = (sp: Record<string, string>) => parseListParams(sp, CONTENT_SPEC);
  it("negative: always the viewer's centre (courses and course exercises)", () => {
    expect(contentCoursesWhere("c1", cp({ q: "x" })).centerId).toBe("c1");
    expect(contentExercisesWhere("c1", cp({ centerId: "c2" })).lesson).toEqual({ module: { course: { centerId: "c1" } } });
  });
  it("positive: escaped title search; course filter narrows exercises", () => {
    expect(JSON.stringify(contentCoursesWhere("c1", cp({ q: "a_b" })).title)).toContain("a\\\\_b");
    const w = contentExercisesWhere("c1", cp({ course: "k1", q: "frac" }));
    expect(w.lesson).toEqual({ module: { course: { centerId: "c1", id: "k1" } } });
    expect(JSON.stringify(w.title)).toContain("frac");
  });
  it("edge: junk view → courses; junk course id ignored", () => {
    expect(cp({ view: "secret" }).filters.view).toBeUndefined();
    expect(cp({ course: "<script>" }).filters.course).toBeUndefined();
  });
  it("positive: the exercise type filter narrows exercises; junk types are ignored", () => {
    expect(contentExercisesWhere("c1", cp({ type: "WORKSHEET" })).exerciseType).toBe("WORKSHEET");
    expect(cp({ type: "DROP TABLE" }).filters.type).toBeUndefined();
    expect(contentExercisesWhere("c1", cp({})).exerciseType).toBeUndefined();
  });
});

import { listHref, listState } from "@/lib/list-params";

describe("paging keeps the view (review on #83)", () => {
  it("edge: page 2 of the Exercises view stays on the Exercises view", () => {
    const p = parseListParams({ view: "exercises", q: "frac" }, CONTENT_SPEC);
    const { current } = listState(p, CONTENT_SPEC);
    const href = listHref("/dashboard/tutor/content-library", current, { page: "2" });
    expect(href).toContain("view=exercises");
    expect(href).toContain("q=frac");
    expect(href).toContain("page=2");
  });
});
