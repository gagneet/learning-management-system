// Server- and client-safe display helpers for finance screens (redesign tokens; status chips carry a word, never colour alone).
import { invoiceStatusLabel } from "@/lib/finance/display";
import { DEFAULT_TIMEZONE, formatInZone } from "@/lib/academic/timezone";

/** $1,250.00 for the centre's own currency; another currency carries its code (USD 1,250.00). */
export function money(value: number | string, currency = "AUD") {
  return Number(value).toLocaleString("en-AU", { style: "currency", currency });
}

/**
 * 17/11/2026: day-first, on the centre's calendar day. Pass the centre's zone (centreTimezone()); it defaults to
 * DEFAULT_TIMEZONE. Unzoned, the server (UTC) wrote US month-first dates and put a due date stored as centre
 * midnight on the day before.
 */
export function shortDate(value: Date | string | null | undefined, timeZone: string = DEFAULT_TIMEZONE) {
  return value ? formatInZone(value, timeZone, "numericDate") : "—";
}

// Tinted chips (text ≥ 4.5:1 on its tint): neutral, info blue, amber, green, red.
const NEUTRAL = "bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200";
const INFO = "bg-[#EAF0FA] text-[#1E4A94] dark:bg-blue-950/60 dark:text-blue-200";
const AMBER = "bg-[#FCF5DD] text-[#6B4E05] dark:bg-amber-950/60 dark:text-amber-200";
const GREEN = "bg-[#E9F5EE] text-[#1F5C39] dark:bg-green-950/60 dark:text-green-200";
const RED = "bg-[#FDECEA] text-[#9B2A20] dark:bg-red-950/60 dark:text-red-200";

const STATUS_CLASSES: Record<string, string> = {
  DRAFT: NEUTRAL,
  SENT: INFO,
  PARTIAL: AMBER,
  PAID: GREEN,
  OVERDUE: RED,
  CANCELLED: NEUTRAL,
  PENDING: AMBER,
  APPROVED: GREEN,
  REJECTED: RED,
  PROCESSED: INFO,
  ACTIVE: GREEN,
  ARCHIVED: NEUTRAL,
};

export function statusClass(status: string) {
  return `inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_CLASSES[status] ?? NEUTRAL}`;
}

/** The chip's word ("Part paid", "Overdue"). */
export const statusLabel = invoiceStatusLabel;

export const card = "rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800";
export const th = "px-4 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400";
export const td = "px-4 py-3 align-top text-[13px] text-ink dark:text-gray-100";
/** Money columns: right-aligned tabular figures. */
export const num = "tabular-nums text-right";
