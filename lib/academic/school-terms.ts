// @featuretrace:school-terms — R2-4: a centre's school terms (Center.settings.terms, default NSW eastern division) and the
// expected school year (recorded at enrolment, else from date of birth with the NSW cut-off). Pure and client-safe.
// Layer: domain
// Data flow: Center.settings.terms → termsFor / termOf → periodRanges, termPoints, attendanceWeeks; User.foundationYear →
//            expectedSchoolYear → parent, supervisor and tutor pages (centre-scoped)
// Related: lib/supervisor-analytics.ts (periodRanges, attendanceWeeks), lib/parent-overview.ts (termPoints),
//          app/api/academic/centre-settings/terms/route.ts, components/SchoolTermsForm.tsx, lib/people.ts (schoolYearOf)
// Tests: tests/api/school-terms.test.ts
import { zonedParts, zonedTimeToUtc } from "@/lib/academic/timezone";

export interface SchoolTerm {
  term: 1 | 2 | 3 | 4;
  /** First and last school day, "YYYY-MM-DD", calendar days in the centre's zone (inclusive). */
  start: string;
  end: string;
}

/**
 * NSW public schools, eastern division, student days. Source: https://education.nsw.gov.au/schooling/calendars/2026 and
 * …/calendars/2027 (fetched 2026-12-09). Western division Term 1 starts a week later: centres there enter their own dates.
 */
export const NSW_TERMS: Record<number, SchoolTerm[]> = {
  2026: [
    { term: 1, start: "2026-02-02", end: "2026-04-02" },
    { term: 2, start: "2026-04-22", end: "2026-07-03" },
    { term: 3, start: "2026-07-21", end: "2026-09-25" },
    { term: 4, start: "2026-10-13", end: "2026-12-17" },
  ],
  2027: [
    { term: 1, start: "2027-02-03", end: "2027-04-09" },
    { term: 2, start: "2027-04-29", end: "2027-07-02" },
    { term: 3, start: "2027-07-20", end: "2027-09-24" },
    { term: 4, start: "2027-10-11", end: "2027-12-17" },
  ],
};

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const isDateKey = (v: unknown): v is string => {
  const m = typeof v === "string" ? DATE_RE.exec(v) : null;
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
};

/** Four terms in order, each start ≤ end, no overlap, all inside `year`; else the reason. */
function checkTerms(year: number, raw: unknown): { ok: true; terms: SchoolTerm[] } | { ok: false; error: string } {
  if (!Array.isArray(raw) || raw.length !== 4) return { ok: false, error: "Enter all four terms" };
  const terms: SchoolTerm[] = [];
  for (const [i, t] of raw.entries()) {
    const r = (t ?? {}) as Record<string, unknown>;
    if (r.term !== i + 1) return { ok: false, error: "Terms must be 1 to 4, in order" };
    if (!isDateKey(r.start) || !isDateKey(r.end)) return { ok: false, error: `Term ${i + 1}: enter a start and an end date` };
    if (!r.start.startsWith(`${year}-`) || !r.end.startsWith(`${year}-`)) return { ok: false, error: `Term ${i + 1} must be inside ${year}` };
    if (r.start > r.end) return { ok: false, error: `Term ${i + 1} ends before it starts` };
    if (i > 0 && r.start <= terms[i - 1].end) return { ok: false, error: `Term ${i + 1} starts before Term ${i} ends` };
    terms.push({ term: (i + 1) as SchoolTerm["term"], start: r.start, end: r.end });
  }
  return { ok: true, terms };
}

/** PUT body `{ year, terms }` → validated terms for that year. */
export function parseTermsInput(input: unknown): { ok: true; year: number; terms: SchoolTerm[] } | { ok: false; error: string } {
  const r = (input ?? {}) as Record<string, unknown>;
  const year = r.year;
  if (typeof year !== "number" || !Number.isInteger(year) || year < 2000 || year > 2100) return { ok: false, error: "Choose a year" };
  const checked = checkTerms(year, r.terms);
  return checked.ok ? { ok: true, year, terms: checked.terms } : checked;
}

const DEFAULT_YEARS = Object.keys(NSW_TERMS).map(Number).sort();

/** The NSW table for `year`; a year without one copies the latest table's days onto that year. */
function defaultTerms(year: number): SchoolTerm[] {
  if (NSW_TERMS[year]) return NSW_TERMS[year];
  // ponytail: day-for-day copy of the latest published year; add the year to NSW_TERMS when the department publishes it.
  const base = NSW_TERMS[DEFAULT_YEARS[DEFAULT_YEARS.length - 1]];
  return base.map((t) => ({ term: t.term, start: `${year}${t.start.slice(4)}`, end: `${year}${t.end.slice(4)}` }));
}

/** The centre's terms for `year` (Center.settings.terms[year]); without valid centre dates, the NSW defaults, flagged. */
export function termsFor(centreSettings: unknown, year: number): { terms: SchoolTerm[]; isDefault: boolean } {
  const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
  const s = isRecord(centreSettings) ? centreSettings : {};
  const all = isRecord(s.terms) ? s.terms : {};
  const own = checkTerms(year, all[String(year)]);
  return own.ok ? { terms: own.terms, isDefault: false } : { terms: defaultTerms(year), isDefault: true };
}

/** The term containing the calendar day, or null in the holidays. */
export function termOf(dateKey: string, terms: SchoolTerm[]): SchoolTerm | null {
  return terms.find((t) => t.start <= dateKey && dateKey <= t.end) ?? null;
}

/** "YYYY-MM-DD" of the instant in the centre's zone. */
export function dateKeyInZone(instant: Date, tz: string): string {
  const p = zonedParts(instant, tz);
  return `${p.year}-${String(p.month + 1).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

const keyToUtc = (key: string, tz: string, plusDays = 0) => zonedTimeToUtc(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10) + plusDays, 0, 0, tz);
/** Midnight starting the term's first day (centre zone). */
export const termStart = (t: SchoolTerm, tz: string): Date => keyToUtc(t.start, tz);
/** Midnight after the term's last day (centre zone): the exclusive end. */
export const termEnd = (t: SchoolTerm, tz: string): Date => keyToUtc(t.end, tz, 1);

/** True when no day of [start, end) is in a term (a week wholly in the school holidays). */
export function isHolidaySpan(centreSettings: unknown, tz: string, start: Date, end: Date): boolean {
  const byYear = new Map<number, SchoolTerm[]>();
  // Walk calendar days (not 24 h steps, which skip a day across a daylight-saving change).
  const first = dateKeyInZone(start, tz);
  const last = dateKeyInZone(new Date(end.getTime() - 1), tz);
  for (let d = new Date(`${first}T00:00:00Z`); ; d = new Date(d.getTime() + 86_400_000)) {
    const key = d.toISOString().slice(0, 10);
    if (key > last) break;
    const year = +key.slice(0, 4);
    if (!byYear.has(year)) byYear.set(year, termsFor(centreSettings, year).terms);
    if (termOf(key, byYear.get(year)!)) return false;
  }
  return true;
}

/**
 * The school year a student is in this calendar year (0 = Foundation, capped at 12; null before Foundation or when unknown): the recorded one (User.foundationYear,
 * see schoolYearOf in lib/people.ts) wins; otherwise from date of birth with the NSW cut-off (turns 5 by 31 July → starts
 * Foundation that year). Never changes on the birthday.
 */
export function expectedSchoolYear(dob: Date | null, foundationYear: number | null | undefined, calendarYear: number): number | null {
  let fy = foundationYear ?? null;
  if (fy === null && dob) {
    const afterCutoff = dob.getUTCMonth() > 6; // August or later
    fy = dob.getUTCFullYear() + 5 + (afterCutoff ? 1 : 0);
  }
  if (fy === null || calendarYear < fy) return null;
  return Math.min(12, calendarYear - fy);
}
