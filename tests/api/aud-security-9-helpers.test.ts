// @featuretrace:same-origin — AUD-security-9: the pure rules behind the Low validation fixes (links, origins, fee plans,
// catch-up moves, who reported an absence).
// Layer: test
// Data flow: isHttpUrl / crossSiteWrite / parseFeePlan / allowedCatchUpMoves / withdrawCheck / childDetail (global)
// Related: lib/same-origin.ts, lib/finance/fee-plan.ts, lib/academic/route-helpers.ts, components/catchups/transitions.ts, lib/parent-session.ts
import { isHttpUrl } from "@/lib/academic/route-helpers";
import { crossSiteWrite } from "@/lib/same-origin";
import { feePlanWrite, parseFeePlan } from "@/lib/finance/fee-plan";
import { allowedCatchUpMoves } from "@/components/catchups/transitions";
import { childDetail, withdrawCheck, type ChildInput } from "@/lib/parent-session";
import { Prisma } from "@prisma/client";

describe("isHttpUrl (B-L8)", () => {
  it.each(["javascript:alert(1)", "data:text/html,x", "ftp://x/y", "not a url", "", 42, null])("neg: refuses %s", (v) => {
    expect(isHttpUrl(v)).toBe(false);
  });
  it("pos: http and https links", () => {
    expect(isHttpUrl("https://zoom.us/j/123")).toBe(true);
    expect(isHttpUrl("http://meet.example.com/a")).toBe(true);
  });
  it("edge: an over-long link is refused", () => {
    expect(isHttpUrl(`https://x.com/${"a".repeat(3000)}`)).toBe(false);
  });
});

describe("crossSiteWrite (A-L9)", () => {
  const PUBLIC = "https://lms.gagneet.com";
  it("neg: a POST from another host on the same site is refused", () => {
    expect(crossSiteWrite("POST", "/api/finance/payments", "https://evil.gagneet.com", "lms.gagneet.com", PUBLIC)).toBe(true);
    expect(crossSiteWrite("DELETE", "/api/v1/absences", "null", "lms.gagneet.com", PUBLIC)).toBe(true);
  });
  it("pos: same origin, or the public URL behind a proxy that rewrote Host", () => {
    expect(crossSiteWrite("POST", "/api/finance/payments", "https://lms.gagneet.com", "lms.gagneet.com", PUBLIC)).toBe(false);
    expect(crossSiteWrite("PATCH", "/api/users/me", "https://lms.gagneet.com", "localhost:3001", PUBLIC)).toBe(false);
  });
  it("edge: reads, non-API paths and requests without Origin pass", () => {
    expect(crossSiteWrite("GET", "/api/notifications", "https://evil.example", "lms.gagneet.com", PUBLIC)).toBe(false);
    expect(crossSiteWrite("POST", "/login", "https://evil.example", "lms.gagneet.com", PUBLIC)).toBe(false);
    expect(crossSiteWrite("POST", "/api/finance/payments", null, "lms.gagneet.com", PUBLIC)).toBe(false);
  });
});

describe("parseFeePlan (A-L4)", () => {
  it("neg: negative, zero, NaN, 3 decimals, bad enums and foreign shapes are refused", () => {
    for (const amount of [-5, 0, "abc", Number.NaN, 1.234, 1e9]) {
      expect(parseFeePlan({ name: "Term", amount, frequency: "TERM" }, false).ok).toBe(false);
    }
    expect(parseFeePlan({ name: "Term", amount: 10, frequency: "HOURLY" }, false).ok).toBe(false);
    expect(parseFeePlan({ status: "DELETED" }, true).ok).toBe(false);
    expect(parseFeePlan({ currency: "aud" }, true).ok).toBe(false);
    expect(parseFeePlan({ applicableCourses: "c1" }, true).ok).toBe(false);
    expect(parseFeePlan({ name: { x: 1 } }, true).ok).toBe(false);
    expect(parseFeePlan({ amount: 10, frequency: "TERM" }, false).ok).toBe(false);
  });
  it("pos: a create is typed: a Decimal amount, trimmed name, empty description cleared", () => {
    const r = parseFeePlan({ name: " Term 1 ", amount: "250.50", frequency: "TERM", description: "" }, false);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.name).toBe("Term 1");
    expect(r.data.amount).toBeInstanceOf(Prisma.Decimal);
    expect(r.data.amount?.toString()).toBe("250.5");
    expect(r.data.description).toBeNull();
  });
  it("edge: an edit returns only what was sent; a cleared id list is stored as SQL NULL", () => {
    const r = parseFeePlan({ status: "ARCHIVED", applicableClasses: null }, true);
    expect(r).toEqual({ ok: true, data: { status: "ARCHIVED", applicableClasses: null } });
    if (r.ok) expect(feePlanWrite(r.data).applicableClasses).toBe(Prisma.DbNull);
  });
});

describe("catch-up moves (B-L6)", () => {
  it("neg: a student can't jump from To do or Past due straight to Done", () => {
    expect(allowedCatchUpMoves("PENDING", false)).toEqual(["IN_PROGRESS"]);
    expect(allowedCatchUpMoves("OVERDUE", false)).toEqual(["IN_PROGRESS"]);
  });
  it("pos: a started catch-up can be finished", () => {
    expect(allowedCatchUpMoves("IN_PROGRESS", false)).toEqual(["COMPLETED"]);
  });
  it("edge: staff may still close an unstarted one and reopen a finished one", () => {
    expect(allowedCatchUpMoves("PENDING", true)).toContain("COMPLETED");
    expect(allowedCatchUpMoves("COMPLETED", true)).toEqual(["IN_PROGRESS"]);
  });
});

describe("who reported the absence (B-L7)", () => {
  const future = { status: "SCHEDULED" as const, startTime: new Date(Date.now() + 86_400_000) };
  const child = (attendance: ChildInput["attendance"]): ChildInput => ({
    enrollmentId: "e1", studentId: "s1", name: "Jane Johnson", attendance, planItems: [], outcomes: [], notes: [], report: null,
  });
  it("neg: a tutor re-marked the parent's absence (note text kept) → the parent can't withdraw it", () => {
    const rec = { status: "ABSENT" as const, notes: "Reported by parent: dentist", markedById: "tutor1" };
    expect(withdrawCheck(future, rec, new Date(), "p1")).toMatchObject({ ok: false, status: 409 });
    expect(childDetail(child(rec), "upcoming", "Australia/Sydney", "p1").canWithdraw).toBe(false);
  });
  it("pos: the parent's own report can be withdrawn before the start", () => {
    const rec = { status: "ABSENT" as const, notes: "Reported by parent", markedById: "p1" };
    expect(withdrawCheck(future, rec, new Date(), "p1")).toEqual({ ok: true });
    expect(childDetail(child(rec), "upcoming", "Australia/Sydney", "p1").canWithdraw).toBe(true);
  });
  it("edge: a record with no marker is the centre's", () => {
    expect(withdrawCheck(future, { status: "ABSENT", notes: "Reported by parent", markedById: null }, new Date(), "p1").ok).toBe(false);
  });
});
