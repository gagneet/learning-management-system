// @featuretrace:help-inbox — URL state for server-rendered lists: whitelisted search, sort, filters and page.
// Layer: domain
// Data flow: page searchParams → parseListParams (whitelist) → Prisma where/orderBy; listHref → toolbar/pager links (global)
// Related: lib/help-inbox.ts, components/help/HelpRequestList.tsx
// Tests: tests/api/help-inbox.test.ts
// ponytail: the UX-4 subset of UX-2 — search, sort, filters, pager. Auto-submit, SortHeader and EmptyState come with UX-2.

export type SearchParams = Record<string, string | string[] | undefined>;
export type SortDir = "asc" | "desc";

export interface ListSpec<S extends string, F extends string> {
  sorts: readonly S[];
  defaultSort: S;
  defaultDir: SortDir;
  /** Allowed values per filter (a list, or a pattern for free values like dates), and the value used when absent. */
  filters: Record<F, { allowed: readonly string[] | RegExp; default?: string }>;
  pageSize?: number;
}

export interface ListParams<S extends string, F extends string> {
  q: string;
  sort: S;
  dir: SortDir;
  filters: Record<F, string | undefined>;
  page: number;
  skip: number;
  take: number;
}

const MAX_Q = 100;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Unknown sort/dir/filter/page values fall back to the spec's defaults; nothing unlisted reaches the query. */
export function parseListParams<S extends string, F extends string>(sp: SearchParams, spec: ListSpec<S, F>): ListParams<S, F> {
  const sortRaw = first(sp.sort);
  const dirRaw = first(sp.dir);
  const pageNum = Number(first(sp.page));
  const page = Number.isInteger(pageNum) && pageNum > 0 ? pageNum : 1;
  const take = spec.pageSize ?? 25;
  const filters = {} as Record<F, string | undefined>;
  for (const key of Object.keys(spec.filters) as F[]) {
    const { allowed, default: fallback } = spec.filters[key];
    const v = first(sp[key]);
    const ok = v !== undefined && (allowed instanceof RegExp ? allowed.test(v) : allowed.includes(v));
    filters[key] = ok ? v : fallback;
  }
  return {
    q: (first(sp.q) ?? "").trim().slice(0, MAX_Q),
    sort: spec.sorts.find((s) => s === sortRaw) ?? spec.defaultSort,
    dir: dirRaw === "asc" || dirRaw === "desc" ? dirRaw : spec.defaultDir,
    filters,
    page,
    skip: (page - 1) * take,
    take,
  };
}

/** Link to the same list with some params changed. Any change other than the page goes back to page 1. */
export function listHref(base: string, current: Record<string, string | undefined>, patch: Record<string, string | undefined>): string {
  const merged: Record<string, string | undefined> = { ...current, ...patch };
  if (!("page" in patch)) delete merged.page;
  const qs = new URLSearchParams(Object.entries(merged).filter((e): e is [string, string] => !!e[1])).toString();
  return qs ? `${base}?${qs}` : base;
}

/** Prisma passes `contains` straight into LIKE, so `%` and `_` would match anything; escape them (and `\`). */
export const escapeLike = (s: string): string => s.replace(/[\\%_]/g, "\\$&");

/**
 * What a list page needs from its parsed params: the URL state for links (defaults left out), whether the
 * viewer narrowed the list (shows Clear, "no matches"), and a key that changes when filters/sort change
 * (re-mounts the toolbar's uncontrolled fields; excludes q so typing keeps focus).
 */
export function listState<S extends string, F extends string>(p: ListParams<S, F>, spec: ListSpec<S, F>) {
  const current: Record<string, string | undefined> = {
    q: p.q || undefined,
    sort: p.sort === spec.defaultSort ? undefined : p.sort,
    dir: p.dir === spec.defaultDir ? undefined : p.dir,
    page: p.page > 1 ? String(p.page) : undefined,
  };
  for (const k of Object.keys(spec.filters) as F[]) {
    current[k] = p.filters[k] === spec.filters[k].default ? undefined : p.filters[k];
  }
  const filtered = !!p.q || (Object.keys(spec.filters) as F[]).some((k) => p.filters[k] !== spec.filters[k].default);
  const { q: _q, page: _page, ...rest } = current;
  return { current, filtered, stateKey: JSON.stringify(rest) };
}
