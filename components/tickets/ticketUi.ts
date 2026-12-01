// Type-only import: this module is also used by client components.
import type { TicketPriority, TicketStatus, TicketType } from "@prisma/client";

export const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "ESCALATED", "RESOLVED", "CLOSED"] as const satisfies readonly TicketStatus[];
export const TICKET_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const satisfies readonly TicketPriority[];
export const TICKET_TYPES = ["GENERAL", "IT", "INVENTORY", "MAINTENANCE", "COMPLAINT"] as const satisfies readonly TicketType[];

export const STATUS_BADGE: Record<TicketStatus, string> = {
  OPEN: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200",
  IN_PROGRESS: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200",
  ESCALATED: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
  RESOLVED: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200",
  CLOSED: "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
};

export const PRIORITY_BADGE: Record<TicketPriority, string> = {
  LOW: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
  MEDIUM: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200",
  HIGH: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200",
  URGENT: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
};

export const label = (v: string) => v.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

/** Open tickets past their SLA deadline (or flagged by the escalation job). */
export function isTicketOverdue(t: { status: TicketStatus; slaDueAt: Date; isOverdue: boolean }, now = new Date()) {
  if (t.status === "RESOLVED" || t.status === "CLOSED") return false;
  return t.isOverdue || t.slaDueAt < now;
}

export const badge = "inline-block text-xs font-semibold px-2 py-0.5 rounded-full";
export const card = "bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700";
export const input =
  "rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2 text-sm";
export const button =
  "rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed";
