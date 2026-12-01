// @featuretrace:list-toolkit — parseListParams whitelist, listHref, LIKE escaping, and the pilot list specs.
// Layer: test
// Related: lib/list-params.ts, lib/list-specs.ts
import { escapeLike, listHref, listState, parseListParams, type ListSpec } from "@/lib/list-params";
import { HELP_LIST_SPEC, helpInboxWhere } from "@/lib/help-inbox";

const SPEC: ListSpec<"name" | "enrolled", "course"> = {
  sorts: ["name", "enrolled"], defaultSort: "name", defaultDir: "asc",
  filters: { course: { allowed: /^[\w-]{1,40}$/ } },
};

describe("parseListParams (UX-2)", () => {
  it("negative: sort=password, dir=sideways, page=-1 / abc fall back", () => {
    expect(parseListParams({ sort: "password", dir: "sideways", page: "-1" }, SPEC)).toMatchObject({ sort: "name", dir: "asc", page: 1, skip: 0 });
    expect(parseListParams({ page: "abc" }, SPEC).page).toBe(1);
  });
  it("negative: a filter value outside its pattern is dropped", () => {
    expect(parseListParams({ course: "x'; drop table" }, SPEC).filters.course).toBeUndefined();
  });
  it("positive: ?q=ann&sort=name&dir=desc&page=2 → skip 25, take 25", () => {
    expect(parseListParams({ q: "ann", sort: "name", dir: "desc", page: "2" }, SPEC)).toMatchObject({ q: "ann", sort: "name", dir: "desc", skip: 25, take: 25 });
  });
  it("edge: q over 100 characters is truncated", () => {
    expect(parseListParams({ q: "x".repeat(120) }, SPEC).q).toHaveLength(100);
  });
  it("listHref drops page when the sort changes", () => {
    expect(listHref("/l", { q: "ann", page: "3" }, { sort: "enrolled", dir: "desc" })).toBe("/l?q=ann&sort=enrolled&dir=desc");
  });
});

describe("escapeLike — search text is literal", () => {
  it("escapes %, _ and backslash", () => {
    expect(escapeLike("50%_off\\")).toBe("50\\%\\_off\\\\");
  });
  it("leaves ordinary text alone", () => {
    expect(escapeLike("Ann O'Neil")).toBe("Ann O'Neil");
  });
  it("edge: the help inbox search uses the escaped text", () => {
    const w = helpInboxWhere({ id: "t", role: "TEACHER", centerId: "c" }, parseListParams({ q: "100%" }, HELP_LIST_SPEC), "Australia/Sydney");
    expect(w.OR?.[1]).toEqual({ message: { contains: "100\\%", mode: "insensitive" } });
  });
});

describe("listState", () => {
  it("defaults are left out of the URL state and don't count as filtered", () => {
    const s = parseListParams({}, HELP_LIST_SPEC);
    expect(listState(s, HELP_LIST_SPEC)).toMatchObject({ filtered: false, current: { status: undefined, sort: undefined } });
  });
  it("a filter or search counts as filtered; the state key ignores q and page", () => {
    const a = listState(parseListParams({ q: "ann", page: "2", status: "all" }, HELP_LIST_SPEC), HELP_LIST_SPEC);
    const b = listState(parseListParams({ q: "bob", status: "all" }, HELP_LIST_SPEC), HELP_LIST_SPEC);
    expect(a.filtered).toBe(true);
    expect(a.current).toMatchObject({ q: "ann", page: "2", status: "all" });
    expect(a.stateKey).toBe(b.stateKey);
  });
});

describe("Pager", () => {
  const { renderToStaticMarkup } = require("react-dom/server") as typeof import("react-dom/server");
  const { createElement } = require("react") as typeof import("react");
  const Pager = require("@/components/list/Pager").default;
  const html = (total: number, page = 1) => renderToStaticMarkup(createElement(Pager, { base: "/l", current: { q: "a" }, page, total, pageSize: 25 }));
  it("edge: exactly one page of results shows no pager (no Next)", () => {
    expect(html(25)).toBe("");
  });
  it("26 results: page 1 has Next to page 2, keeping the search", () => {
    expect(html(26)).toContain('href="/l?q=a&amp;page=2"');
    expect(html(26)).not.toContain("Previous");
  });
  it("last page has Previous and no Next", () => {
    const h = html(60, 3);
    expect(h).toContain("Previous");
    expect(h).not.toContain("Next");
    expect(h).toContain("Page 3 of 3");
  });
});
