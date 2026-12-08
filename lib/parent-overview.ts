// @featuretrace:parent-overview — Pure shaping for the parent dashboard: Year-level subject cards, the level-vs-age line by term,
// session/payment labels. Families see Year levels only: no assessment age, XP or rank ever leaves the server.
// Layer: domain
// Data flow: app/dashboard/parent/page.tsx (Prisma rows) → these helpers → ParentDashboardView props (centre-scoped)
// Related: app/dashboard/parent/page.tsx
//          app/dashboard/parent/ParentDashboardView.tsx
//          lib/tutoring/levels.ts (levelLabel FAMILY)
// Tests: tests/api/parent-overview.test.ts
import { zonedParts, zonedTimeToUtc } from "@/lib/academic/route-helpers";
import { chronoAge, expectedYear } from "@/lib/supervisor-analytics";

/** "Foundation" → 0, "Year 7" → 7; anything else → null. */
export function yearOrdinal(label: string | null | undefined): number | null {
  if (!label) return null;
  if (label === "Foundation") return 0;
  const m = /^Year (\d{1,2})$/.exec(label);
  return m ? Number(m[1]) : null;
}

export const yearName = (n: number): string => (n === 0 ? "Foundation" : `Year ${n}`);
/** Short axis label: "F", "Yr 4". */
export const yearShort = (n: number): string => (n === 0 ? "F" : `Yr ${Math.round(n)}`);

const SUBJECT_NAMES: Record<string, string> = {
  MATHEMATICS: "Numeracy",
  ENGLISH: "English",
  READING: "Reading",
  WRITING: "Writing",
  SCIENCE: "Science",
  STEM: "STEM",
};
export const subjectName = (s: string): string => SUBJECT_NAMES[s] ?? s.charAt(0) + s.slice(1).toLowerCase();

export type ProgressTag = "ahead" | "on" | "help";
export const TAGS: Record<ProgressTag, { label: string; bg: string; ink: string }> = {
  ahead: { label: "Ahead", bg: "#E9F5EE", ink: "#2E7D4F" },
  on: { label: "On track", bg: "#EEECFA", ink: "#4E43B8" },
  help: { label: "Extra support", bg: "#FDF1E6", ink: "#9A4A0C" },
};

/** Level minus age in years → a word for families: a year or more behind is extra support, a year or more ahead is ahead. */
export function progressTag(gap: number): ProgressTag {
  if (gap <= -1) return "help";
  if (gap >= 1) return "ahead";
  return "on";
}

export interface TermPoint {
  label: string;
  /** Last instant counted for this term (now for the current term); null for terms still to come. */
  at: Date | null;
}

/** Terms 1–4 of the current year (calendar quarters, centre time). */
export function termPoints(now: Date, tz: string): TermPoint[] {
  const { year } = zonedParts(now, tz);
  return [0, 1, 2, 3].map((q) => {
    const start = zonedTimeToUtc(year, q * 3, 1, 0, 0, tz);
    const end = zonedTimeToUtc(year, q * 3 + 3, 1, 0, 0, tz);
    return { label: `Term ${q + 1}`, at: start > now ? null : end < now ? new Date(end.getTime() - 1) : now };
  });
}

/**
 * The child's Year level at the end of each term from the placement history (latest change on or before then);
 * null before the first placement and for terms to come.
 */
export function levelByTerm(history: { at: Date; year: string | null }[], terms: TermPoint[]): (number | null)[] {
  const sorted = [...history].sort((a, b) => a.at.getTime() - b.at.getTime());
  return terms.map((t) => {
    if (!t.at) return null;
    let v: number | null = null;
    for (const h of sorted) if (h.at <= t.at!) v = yearOrdinal(h.year) ?? v;
    return v;
  });
}

/** Age-expected Year level at each term (null for terms to come). */
export function expectedByTerm(dob: Date, terms: TermPoint[]): (number | null)[] {
  return terms.map((t) => (t.at ? expectedYear(chronoAge(dob, t.at)) : null));
}

const fmt = (tz: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-AU", { timeZone: tz, ...o });
const dayKey = (d: Date, tz: string) => fmt(tz, { year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

/** "Today" or "Mon 30 Nov" in centre time. */
export function dayLabel(d: Date, now: Date, tz: string): string {
  if (dayKey(d, tz) === dayKey(now, tz)) return "Today";
  return fmt(tz, { weekday: "short", day: "numeric", month: "short" }).format(d).replace(",", "");
}

/** "today", "yesterday", "Tuesday" within the week, else "Wed 18 Nov" (centre time) — for "Priya Sharma · Tuesday". */
export function relativeDay(d: Date, now: Date, tz: string): string {
  const ymd = (x: Date) => {
    const p = Object.fromEntries(fmt(tz, { year: "numeric", month: "numeric", day: "numeric" }).formatToParts(x).map((q) => [q.type, Number(q.value)]));
    return Date.UTC(p.year, p.month - 1, p.day);
  };
  const days = Math.round((ymd(now) - ymd(d)) / 86_400_000);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days > 1 && days < 7) return fmt(tz, { weekday: "long" }).format(d);
  return dayLabel(d, now, tz);
}

/** "18 Nov" in centre time. */
export const dayMonth = (d: Date, tz: string): string => fmt(tz, { day: "numeric", month: "short" }).format(d);

/** "Mon 7 Dec · 4:00 PM" in centre time. */
export function whenLabel(d: Date, tz: string): string {
  const day = fmt(tz, { weekday: "short", day: "numeric", month: "short" }).format(d).replace(",", "");
  const time = fmt(tz, { hour: "numeric", minute: "2-digit", hour12: true }).format(d).replace(/\s?([ap])\.?m\.?/i, (_, p: string) => ` ${p.toUpperCase()}M`);
  return `${day} · ${time}`;
}

export type ModeId = "ONLINE" | "PHYSICAL" | "HYBRID";
export const modeLabel = (m: string): string => (m === "ONLINE" ? "Online" : m === "HYBRID" ? "Hybrid" : "In room");

export const LESSONS_PER_LEVEL = 25;

/**
 * The centre's rule (refreshLessonProgress in lib/academic/lesson-progress.ts): ready for the level test once 25 lessons at
 * the current level are completed. WF-12: the card follows the count, not a stored flag that can disagree with it.
 */
export const readyForLevelTest = (lessonsCompleted: number): boolean => lessonsCompleted >= LESSONS_PER_LEVEL;

/** The line under a subject card. */
export function nextStep(lessonsCompleted: number): string {
  if (readyForLevelTest(lessonsCompleted)) return "Ready for the next level test";
  const left = LESSONS_PER_LEVEL - lessonsCompleted;
  return `${left} lesson${left === 1 ? "" : "s"} to the next level test`;
}

/** Family words for AgeAssessmentHistory.changeType. */
export const CHANGE_WORDS: Record<string, string> = {
  INITIAL_PLACEMENT: "Placed",
  PROMOTED: "Moved up",
  LEVEL_SKIPPED: "Skipped a level",
  REGRESSED: "Moved back",
  MANUAL_OVERRIDE: "Changed by the centre",
};

export interface LevelChange {
  id: string;
  /** "Moved up", "Moved back", "Placed", … */
  change: string;
  from: string | null;
  to: string;
  /** Null when the date is not known (a change found only by comparing with the current level). */
  when: string | null;
  reason: string | null;
}

/** "Moved up" / "Moved back" when both ends are Year levels; otherwise null. */
function direction(from: string | null, to: string): string | null {
  const a = yearOrdinal(from);
  const b = yearOrdinal(to);
  if (a === null || b === null || a === b) return null;
  return b > a ? "Moved up" : "Moved back";
}

/**
 * WF-12: the level changes (newest first) told so they agree with the current level. A change between two Year levels is
 * named by its direction, and when the latest recorded change ends somewhere other than the current level (say a move
 * back after a promotion that was not logged), that move is added at the top rather than left silent.
 */
export function levelStory(current: string, history: LevelChange[]): LevelChange[] {
  const told = history.map((h) => ({ ...h, change: direction(h.from, h.to) ?? h.change }));
  const latest = told[0];
  if (latest && latest.to !== current) {
    told.unshift({
      id: "current",
      change: direction(latest.to, current) ?? "Changed",
      from: latest.to,
      to: current,
      when: null,
      reason: "Changed by the centre",
    });
  }
  return told;
}

/** One line for the card: "Moved up from Year 3 · 2 Dec 2026"; null with no change since the first placement. */
export function latestChange(story: LevelChange[]): string | null {
  const c = story[0];
  if (!c || !c.from) return null;
  return `${c.change} from ${c.from}${c.when ? ` · ${c.when}` : ""}`;
}

/** "11 / 12", or what an empty figure means ("No homework set this term"). */
export const termFigure = (n: number, d: number, none: string): string => (d > 0 ? `${n} / ${d}` : none);

/** Whole-Year axis around the values with one Year of room either side (never below Foundation, at most 6 steps). */
export function yearAxis(values: (number | null)[]): { min: number; max: number } | null {
  const v = values.filter((x): x is number => x !== null);
  if (v.length === 0) return null;
  const min = Math.max(0, Math.min(...v) - 1);
  return { min, max: Math.min(min + 6, Math.max(...v) + 1) };
}
