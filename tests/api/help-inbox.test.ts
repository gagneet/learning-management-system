// @featuretrace:help-inbox — URL list params (UX-2 subset) and the help inbox query: scope, filters, sort, response times.
// Layer: test
// Related: lib/list-params.ts, lib/help-inbox.ts, components/help/HelpRequestList.tsx
import { listHref, parseListParams } from "@/lib/list-params";
import { crumbsFor } from "@/lib/navigation";
import { HELP_LIST_SPEC, formatDuration, helpInboxOrderBy, helpInboxWhere, median } from "@/lib/help-inbox";

const TZ = "Australia/Sydney";
const teacher = { id: "t1", role: "TEACHER", centerId: "c1" };
const supervisor = { id: "sv1", role: "CENTER_SUPERVISOR", centerId: "c1" };
const parse = (sp: Record<string, string | string[] | undefined>) => parseListParams(sp, HELP_LIST_SPEC);

describe("parseListParams — negative: anything off the whitelist falls back to defaults", () => {
  it("unknown sort, dir, page and filter values", () => {
    const p = parse({ sort: "password", dir: "sideways", page: "-1", status: "BOGUS", priority: "URGENTISH" });
    expect(p).toMatchObject({ sort: "created", dir: "asc", page: 1, skip: 0, take: 25 });
    expect(p.filters).toMatchObject({ status: "open", priority: undefined });
  });
  it("page=abc and page=1.5 are page 1", () => {
    expect(parse({ page: "abc" }).page).toBe(1);
    expect(parse({ page: "1.5" }).page).toBe(1);
  });
  it("dates must be YYYY-MM-DD", () => {
    expect(parse({ from: "yesterday", to: "2026-13-45'; drop" }).filters).toMatchObject({ from: undefined, to: undefined });
  });
  it("q is trimmed and cut at 100 characters; arrays take the first value", () => {
    expect(parse({ q: `  ${"a".repeat(150)}  ` }).q).toHaveLength(100);
    expect(parse({ q: ["ann", "bob"] }).q).toBe("ann");
  });
});

describe("parseListParams — positive", () => {
  it("maps q, sort, dir, filters and page to skip/take", () => {
    const p = parse({ q: "ann", sort: "priority", dir: "desc", page: "2", status: "RESOLVED", priority: "HIGH", from: "2026-11-01" });
    expect(p).toMatchObject({ q: "ann", sort: "priority", dir: "desc", page: 2, skip: 25, take: 25 });
    expect(p.filters).toEqual({ status: "RESOLVED", priority: "HIGH", from: "2026-11-01", to: undefined });
  });
});

describe("listHref", () => {
  const current = { q: "ann", status: "all", page: "3" };
  it("drops page when search, sort or a filter changes", () => {
    expect(listHref("/x", current, { sort: "priority" })).toBe("/x?q=ann&status=all&sort=priority");
  });
  it("keeps the rest when only the page changes, and drops empty values", () => {
    expect(listHref("/x", current, { page: "4", q: "" })).toBe("/x?status=all&page=4");
  });
  it("no params gives the bare path", () => {
    expect(listHref("/x", {}, {})).toBe("/x");
  });
});

describe("helpInboxWhere — scope", () => {
  it("negative: a tutor only ever sees their own sessions in their centre", () => {
    expect(helpInboxWhere(teacher, parse({}), TZ)).toMatchObject({ centreId: "c1", session: { tutorId: "t1" } });
  });
  it("negative: a supervisor is held to their centre, with no tutor filter", () => {
    const w = helpInboxWhere(supervisor, parse({}), TZ);
    expect(w.centreId).toBe("c1");
    expect(w.session).toBeUndefined();
  });
  it("a super admin sees every centre", () => {
    expect(helpInboxWhere({ ...supervisor, role: "SUPER_ADMIN" }, parse({}), TZ).centreId).toBeUndefined();
  });
});

describe("helpInboxWhere — filters", () => {
  it("default is the open statuses", () => {
    expect(helpInboxWhere(teacher, parse({}), TZ).status).toEqual({ in: ["PENDING", "ACKNOWLEDGED", "IN_PROGRESS"] });
  });
  it("status=all removes the status filter; a single status is exact", () => {
    expect(helpInboxWhere(teacher, parse({ status: "all" }), TZ).status).toBeUndefined();
    expect(helpInboxWhere(teacher, parse({ status: "RESOLVED" }), TZ).status).toBe("RESOLVED");
  });
  it("search matches student name or message, case-insensitively", () => {
    expect(helpInboxWhere(teacher, parse({ q: "Ann" }), TZ).OR).toEqual([
      { student: { name: { contains: "Ann", mode: "insensitive" } } },
      { message: { contains: "Ann", mode: "insensitive" } },
    ]);
  });
  it("edge: a date range covers whole centre-local days (Sydney is UTC+11 in December)", () => {
    const w = helpInboxWhere(teacher, parse({ from: "2026-12-01", to: "2026-12-01" }), TZ);
    expect(w.createdAt).toEqual({ gte: new Date("2026-11-30T13:00:00Z"), lt: new Date("2026-12-01T13:00:00Z") });
  });
});

describe("helpInboxOrderBy", () => {
  it("default: waited longest first", () => {
    expect(helpInboxOrderBy(parse({}))).toEqual([{ createdAt: "asc" }]);
  });
  it("priority sorts by priority, then oldest first", () => {
    expect(helpInboxOrderBy(parse({ sort: "priority", dir: "desc" }))).toEqual([{ priority: "desc" }, { createdAt: "asc" }]);
  });
});

describe("response times", () => {
  it("formatDuration", () => {
    expect(formatDuration(20_000)).toBe("under a minute");
    expect(formatDuration(12 * 60_000)).toBe("12 min");
    expect(formatDuration(65 * 60_000)).toBe("1 h 5 min");
    expect(formatDuration(26 * 3_600_000)).toBe("1 d 2 h");
  });
  it("median: odd, even, empty", () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});

describe("crumbs: a help request sits under its inbox", () => {
  it.each([
    ["TEACHER", "tutor"],
    ["CENTER_SUPERVISOR", "supervisor"],
  ])("%s", (role, area) => {
    const c = crumbsFor(`/dashboard/${area}/help/h1`, role, {}).map((x) => x.href);
    expect(c.slice(-2)).toEqual([`/dashboard/${area}/help`, `/dashboard/${area}/help/h1`]);
  });
});
