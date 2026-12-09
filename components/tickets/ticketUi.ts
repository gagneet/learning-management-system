// @featuretrace:tickets — Shared ticket vocabulary and redesign styles (status / priority chips with words, SLA escalation chip).
// Layer: frontend
// Related: components/tickets/TicketListPage.tsx, TicketDetailPage.tsx, TicketDetailControls.tsx, TicketCreateForm.tsx
//          app/dashboard/supervisor/governance/* (reuses badge / card / input / button)
// Tests: tests/api/ticket-ui.test.ts
// Type-only import: this module is also used by client components.
import type { TicketPriority, TicketStatus, TicketType } from "@prisma/client";

export const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "ESCALATED", "RESOLVED", "CLOSED"] as const satisfies readonly TicketStatus[];
export const TICKET_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const satisfies readonly TicketPriority[];
export const TICKET_TYPES = ["GENERAL", "IT", "INVENTORY", "MAINTENANCE", "COMPLAINT"] as const satisfies readonly TicketType[];
/** WF-14: what a parent may raise (the API refuses the rest from parents). GENERAL reads "Question" to a parent. */
export const PARENT_TICKET_TYPES = ["GENERAL", "COMPLAINT"] as const satisfies readonly TicketType[];


// Tinted chips; the text is ≥ 4.5:1 on its tint in light mode and on the dark variants.
const NEUTRAL = "bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200";
const INFO = "bg-[#EAF0FA] text-[#1E4A94] dark:bg-blue-950/60 dark:text-blue-200";
const AMBER = "bg-[#FCF5DD] text-[#6B4E05] dark:bg-amber-950/60 dark:text-amber-200";
const ORANGE = "bg-[#FDF1E6] text-[#7E3D12] dark:bg-orange-950/60 dark:text-orange-200";
const RED = "bg-[#FDECEA] text-[#9B2A20] dark:bg-red-950/60 dark:text-red-200";
const GREEN = "bg-[#E9F5EE] text-[#1F5C39] dark:bg-green-950/60 dark:text-green-200";

export const STATUS_BADGE: Record<TicketStatus, string> = {
  OPEN: INFO,
  IN_PROGRESS: AMBER,
  ESCALATED: RED,
  RESOLVED: GREEN,
  CLOSED: NEUTRAL,
};

export const PRIORITY_BADGE: Record<TicketPriority, string> = {
  LOW: NEUTRAL,
  MEDIUM: INFO,
  HIGH: ORANGE,
  URGENT: RED,
};

export const label = (v: string) => v.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
export const ticketTypeWord = (t: TicketType, parent: boolean): string => (parent && t === "GENERAL" ? "Question" : t === "IT" ? "IT" : label(t));
/** R2-10: the type filter's options: a parent sees only the types a parent can raise, in a parent's words. */
export const ticketTypeOptions = (parent: boolean): [TicketType, string][] =>
  (parent ? PARENT_TICKET_TYPES : TICKET_TYPES).map((t) => [t, ticketTypeWord(t, parent)]);

/** Open tickets past their SLA deadline (or flagged by the escalation job). */
export function isTicketOverdue(t: { status: TicketStatus; slaDueAt: Date; isOverdue: boolean }, now = new Date()) {
  if (t.status === "RESOLVED" || t.status === "CLOSED") return false;
  return t.isOverdue || t.slaDueAt < now;
}

const SOON_MS = 24 * 60 * 60 * 1000;

/** The SLA escalation chip: Escalated (by the job or a person), Past SLA, Due soon (< 24 h), or null. Solid for the first two. */
export function slaChip(t: { status: TicketStatus; slaDueAt: Date; isOverdue: boolean }, now = new Date()): { label: string; cls: string } | null {
  if (t.status === "RESOLVED" || t.status === "CLOSED") return null;
  if (t.status === "ESCALATED") return { label: "Escalated", cls: "bg-[#9B2A20] text-white dark:bg-red-700" };
  if (isTicketOverdue(t, now)) return { label: "Past SLA", cls: "bg-[#C2362B] text-white dark:bg-red-700" };
  if (t.slaDueAt.getTime() - now.getTime() < SOON_MS) return { label: "Due soon", cls: AMBER };
  return null;
}

export const badge = "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold";
export const card = "rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800";
export const input =
  "min-h-11 rounded-[10px] border border-line bg-white px-3 py-2 text-sm text-ink dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100";
export const button =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60";
/** Primary (role ink) and secondary (outlined) fills for `button`. */
export const primaryFill = "bg-[var(--role-ink,#1C2430)] text-white hover:brightness-110 dark:bg-white dark:text-ink";
export const secondaryFill = "border border-line-hover bg-white text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white";
export const dangerFill = "bg-[#C2362B] text-white hover:bg-[#9B2A20]";
