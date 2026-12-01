// Server- and client-safe display helpers for finance screens.

export function money(value: number | string, currency = "USD") {
  return Number(value).toLocaleString(undefined, { style: "currency", currency });
}

export function shortDate(value: Date | string | null | undefined) {
  return value ? new Date(value).toLocaleDateString() : "—";
}

const STATUS_CLASSES: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
  SENT: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  PARTIAL: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  PAID: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  OVERDUE: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  CANCELLED: "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400",
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  APPROVED: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  REJECTED: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  PROCESSED: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  ACTIVE: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  ARCHIVED: "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400",
};

export function statusClass(status: string) {
  return `inline-block text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_CLASSES[status] ?? STATUS_CLASSES.DRAFT}`;
}

export const card =
  "bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700";
export const th = "px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase";
export const td = "px-4 py-3 text-sm text-gray-700 dark:text-gray-300";
