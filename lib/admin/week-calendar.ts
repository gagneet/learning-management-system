// @featuretrace:p7-admin — Class week calendar: a class's active schedule rules laid out on the seven days of one week.
// Layer: domain
// Data flow: ClassScheduleRule[] + week (Monday, centre-local date) → weekSlots → app/admin/classes/[id]/schedule/WeekCalendar.tsx
// Related: app/admin/classes/[id]/schedule/page.tsx
// Tests: tests/api/p7-admin-pages.test.ts

export interface ScheduleRuleLike {
  id: string;
  daysOfWeek: number[];
  startTime: string;
  durationMin: number;
  startDate: Date;
  endDate: Date | null;
  isActive: boolean;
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

/** Each day of the week with the active rules that fall on it, earliest first. */
export function weekSlots(rules: ScheduleRuleLike[], monday: string): WeekDay[] {
  return weekDays(monday).map((d) => ({
    ...d,
    slots: rules
      .filter((r) => r.isActive && r.daysOfWeek.includes(d.weekday) && iso(r.startDate.getTime()) <= d.date && (!r.endDate || iso(r.endDate.getTime()) >= d.date))
      .map((r) => ({ ruleId: r.id, start: r.startTime, end: addMinutes(r.startTime, r.durationMin), durationMin: r.durationMin }))
      .sort((a, b) => a.start.localeCompare(b.start)),
  }));
}
