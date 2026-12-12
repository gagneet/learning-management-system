import { NextResponse } from "next/server";
import { centreRow } from "@/lib/request-cache";

/** Fallback only: centres carry their own IANA zone in Center.timezone. */
import { DEFAULT_TIMEZONE, isValidTimeZone } from "./timezone";

/** The centre's configured timezone, falling back to DEFAULT_TIMEZONE. */
export async function centreTimezone(centreId: string | null | undefined): Promise<string> {
  if (!centreId) return DEFAULT_TIMEZONE;
  const centre = await centreRow(centreId);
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

/** AUD-security-9 (B-L8): a link staff type (meeting, recording) is an absolute http(s) URL; anything else (javascript:, data:) is refused. */
export function isHttpUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const { protocol } = new URL(value.trim());
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

/** The JSON body, or a 400 when it isn't JSON (moved from lib/api-utils, AUD-simplify-6). */
export async function parseRequestBody<T = Record<string, unknown>>(
  request: Request
): Promise<{ body: T } | { error: NextResponse }> {
  try {
    return { body: (await request.json()) as T };
  } catch {
    return { error: NextResponse.json({ success: false, error: "Invalid JSON in request body" }, { status: 400 }) };
  }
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

export { DEFAULT_TIMEZONE, isValidTimeZone, zonedParts, zonedTimeToUtc, dayRangeInZone } from "./timezone";
