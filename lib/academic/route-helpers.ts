import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Fallback only: centres carry their own IANA zone in Center.timezone. */
export const DEFAULT_TIMEZONE = "Australia/Sydney";

/** The centre's configured timezone, falling back to DEFAULT_TIMEZONE. */
export async function centreTimezone(centreId: string | null | undefined): Promise<string> {
  if (!centreId) return DEFAULT_TIMEZONE;
  const centre = await prisma.center.findUnique({ where: { id: centreId }, select: { timezone: true } });
  return centre && isValidTimeZone(centre.timezone) ? centre.timezone : DEFAULT_TIMEZONE;
}

/** Type guard: value is one of a Prisma enum's values (or a string list). */
export function isOneOf<T extends string>(
  allowed: Record<string, T> | readonly T[],
  value: unknown
): value is T {
  const values: readonly string[] = Array.isArray(allowed) ? allowed : Object.values(allowed);
  return typeof value === "string" && values.includes(value);
}

/** Parses a date-ish input; returns null when missing or invalid. */
export function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Maps lib/tenancy errors to 401/403; returns null for anything else. */
export function tenancyErrorResponse(error: unknown): NextResponse | null {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (message === "FORBIDDEN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (message.startsWith("SECURITY_VIOLATION")) {
    return NextResponse.json({ error: "centreId cannot be provided in request body" }, { status: 403 });
  }
  return null;
}

/** True when Prisma rejected a unique constraint. */
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";
}

export function isValidTimeZone(timeZone: unknown): timeZone is string {
  if (typeof timeZone !== "string" || !timeZone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Calendar parts of an instant as seen in `timeZone` (month is 0-based). */
export function zonedParts(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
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
