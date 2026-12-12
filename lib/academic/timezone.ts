// @featuretrace:centre-time — Pure timezone helpers (no Prisma, no Next server imports) so client components can use them.
// Moved unchanged from lib/academic/route-helpers.ts, which re-exports them.
export const DEFAULT_TIMEZONE = "Australia/Sydney";

export function isValidTimeZone(timeZone: unknown): timeZone is string {
  if (typeof timeZone !== "string" || !timeZone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** How formatInZone writes an instant. All are Australian (day-first) and in the given zone. */
export type ZonedFormat = "time" | "date" | "dayMonth" | "monthYear" | "longDate" | "dayDate" | "numericDate" | "dateTime" | "dayDateTime" | "longDateTime" | "stamp";

const ZONED_FORMATS: Record<ZonedFormat, Intl.DateTimeFormatOptions> = {
  /** 4:25 pm */
  time: { hour: "numeric", minute: "2-digit" },
  /** 8 Dec 2026 */
  date: { day: "numeric", month: "short", year: "numeric" },
  /** 8 Dec (charts, short lists) */
  dayMonth: { day: "numeric", month: "short" },
  /** December 2026 */
  monthYear: { month: "long", year: "numeric" },
  /** Tuesday 8 December 2026 (printed reports) */
  longDate: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  /** Tue 8 Dec */
  dayDate: { weekday: "short", day: "numeric", month: "short" },
  /** 08/12/2026 */
  numericDate: { day: "2-digit", month: "2-digit", year: "numeric" },
  /** 8 Dec 2026, 4:25 pm */
  dateTime: { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" },
  /** Tue 8 Dec, 4:25 pm */
  dayDateTime: { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" },
  /** Tuesday 8 December 2026, 4:25 pm (a session's own page) */
  longDateTime: { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" },
  /** 08/12/2026, 4:33:10 pm (audit rows) */
  stamp: { day: "2-digit", month: "2-digit", year: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit" },
};

/**
 * An instant written in `timeZone` (the centre's, from centreTimezone()) in Australian format.
 * Use this instead of toLocaleString()/toLocaleDateString()/toLocaleTimeString(): without a zone those use the
 * server's zone (UTC in production) in server components and the viewer's zone in client components, so the same
 * session shows three different times. Unknown zone → DEFAULT_TIMEZONE; missing or invalid date → "—".
 */
export function formatInZone(value: Date | string | null | undefined, timeZone: string, format: ZonedFormat = "dateTime"): string {
  if (value === null || value === undefined) return "—";
  const instant = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(instant.getTime())) return "—";
  const zone = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  // R2-14: one style everywhere: "Tue 8 Dec, 4:30 pm". en-AU puts a comma after the weekday (the design has none) and
  // joins a long date to its time with " at "; both are normalised so every preset separates date and time with ", ".
  return new Intl.DateTimeFormat("en-AU", { ...ZONED_FORMATS[format], timeZone: zone })
    .format(instant)
    .replace(/^([A-Za-z]+),/, "$1")
    .replace(/ at (\d)/, ", $1");
}

/** Calendar parts of an instant as seen in `timeZone` (month is 0-based). Unknown zone → DEFAULT_TIMEZONE, as in formatInZone. */
export function zonedParts(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return {
    year: get("year"),
    month: get("month") - 1,
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

/** "YYYY-MM-DD" of the instant in `timeZone` (the centre's day; compares and sorts as text). */
export function dayKeyInZone(instant: Date, timeZone: string): string {
  const p = zonedParts(instant, timeZone);
  return `${p.year}-${String(p.month + 1).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

function offsetMs(instant: Date, timeZone: string): number {
  const p = zonedParts(instant, timeZone);
  const asUtc = Date.UTC(p.year, p.month, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/**
 * Converts a wall-clock time in `timeZone` to the UTC instant.
 * Day/month overflow is normalised (e.g. day 32 rolls into the next month).
 */
export function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string
): Date {
  const guess = Date.UTC(year, month, day, hour, minute);
  const first = offsetMs(new Date(guess), timeZone);
  const second = offsetMs(new Date(guess - first), timeZone);
  return new Date(guess - second);
}

/** [start, end) of the calendar day containing `instant` in `timeZone`. */
export function dayRangeInZone(instant: Date, timeZone: string): { start: Date; end: Date } {
  const p = zonedParts(instant, timeZone);
  return {
    start: zonedTimeToUtc(p.year, p.month, p.day, 0, 0, timeZone),
    end: zonedTimeToUtc(p.year, p.month, p.day + 1, 0, 0, timeZone),
  };
}
