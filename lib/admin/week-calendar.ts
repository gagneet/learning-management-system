// @featuretrace:p7-admin — Class week calendar: a class's active schedule rules laid out on the seven days of one week.
// R2-12: and the class's real sessions (centre time), so a class booked without rules still shows when it meets.
// Layer: domain
// Data flow: ClassScheduleRule[] + Session[] + week (Monday, centre-local date) → weekSlots / weeklyPattern → schedule page (centre-scoped)
// Related: app/admin/classes/[id]/schedule/page.tsx
// Tests: tests/api/p7-admin-pages.test.ts, tests/api/admin-screens.test.ts
import { zonedParts } from "@/lib/academic/timezone";

export interface ScheduleRuleLike {
  id: string;
  daysOfWeek: number[];
  startTime: string;
  durationMin: number;
  startDate: Date;
  endDate: Date | null;
  isActive: boolean;
}

export interface SessionLike {
  id: string;
  startTime: Date;
  endTime: Date | null;
  duration: number | null;
}

export interface WeekSlot {
  ruleId: string;
  start: string;
  end: string;
  durationMin: number;
}

export interface WeekDay {
  /** YYYY-MM-DD. */
  date: string;
  /** Mon … Sun. */
  label: string;
  /** 0 = Sunday … 6 = Saturday (the rule's convention). */
  weekday: number;
  slots: WeekSlot[];
}

const LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);

/** Monday of the week `date` (YYYY-MM-DD) falls in. */
export function mondayOf(date: string): string {
  const t = utc(date);
  const dow = new Date(t).getUTCDay();
  return iso(t - ((dow + 6) % 7) * DAY);
}

export function weekDays(monday: string): Omit<WeekDay, "slots">[] {
  return Array.from({ length: 7 }, (_, i) => {
    const t = utc(monday) + i * DAY;
    const weekday = new Date(t).getUTCDay();
    return { date: iso(t), label: LABELS[weekday], weekday };
  });
}

function addMinutes(hhmm: string, min: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = (((h * 60 + m + min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

const minutesOf = (s: SessionLike) =>
  s.duration ?? (s.endTime ? Math.max(0, Math.round((s.endTime.getTime() - s.startTime.getTime()) / 60_000)) : 60);

/** A session's day (YYYY-MM-DD), weekday and HH:mm in the centre's zone. */
function local(at: Date, tz: string) {
  const p = zonedParts(at, tz);
  const t = Date.UTC(p.year, p.month, p.day);
  return { date: iso(t), weekday: new Date(t).getUTCDay(), time: `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}` };
}

/**
 * Each day of the week with the active rules that fall on it, and the class's sessions that day (in `tz`),
 * earliest first. A session at the same start as a rule's slot is that slot, so it shows once.
 */
export function weekSlots(rules: ScheduleRuleLike[], monday: string, sessions: SessionLike[] = [], tz = "UTC"): WeekDay[] {
  const booked = sessions.map((s) => ({ s, at: local(s.startTime, tz) }));
  return weekDays(monday).map((d) => {
    const fromRules = rules
      .filter((r) => r.isActive && r.daysOfWeek.includes(d.weekday) && iso(r.startDate.getTime()) <= d.date && (!r.endDate || iso(r.endDate.getTime()) >= d.date))
      .map((r) => ({ ruleId: r.id, start: r.startTime, end: addMinutes(r.startTime, r.durationMin), durationMin: r.durationMin }));
    const fromSessions = booked
      .filter((b) => b.at.date === d.date && !fromRules.some((r) => r.start === b.at.time))
      .map(({ s, at }) => ({ ruleId: `session-${s.id}`, start: at.time, end: addMinutes(at.time, minutesOf(s)), durationMin: minutesOf(s) }));
    return { ...d, slots: [...fromRules, ...fromSessions].sort((a, b) => a.start.localeCompare(b.start)) };
  });
}

/** When the class meets, from its sessions: "Mon 16:30", Monday first, each weekday and time once. */
export function weeklyPattern(sessions: SessionLike[], tz: string): string[] {
  const seen = new Map<string, number>();
  for (const s of sessions) {
    const at = local(s.startTime, tz);
    seen.set(`${LABELS[at.weekday]} ${at.time}`, ((at.weekday + 6) % 7) * 1440 + Number(at.time.slice(0, 2)) * 60 + Number(at.time.slice(3)));
  }
  return [...seen.entries()].sort((a, b) => a[1] - b[1]).map(([k]) => k);
}
