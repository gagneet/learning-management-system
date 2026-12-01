// @featuretrace:wayfinding — One colour per role (matches the role badge), used for the header bar and back pill.
// Layer: frontend
// Data flow: session role → roleTint → header bar, back pill, role badge (global)
// Related: components/navigation/Wayfinding.tsx
//          components/Header.tsx

export interface RoleTint {
  /** The thin bar under the top row. */
  bar: string;
  /** The back pill: tinted surface, AA text, ring and focus ring. */
  pill: string;
  /** The role badge in the account button. */
  badge: string;
}

const tint = (bar: string, pill: string, badge: string): RoleTint => ({ bar, pill, badge });

// Literal class strings so Tailwind keeps them.
const TINTS: Record<string, RoleTint> = {
  SUPER_ADMIN: tint(
    "bg-purple-500",
    "bg-purple-50 text-purple-800 ring-purple-200 hover:bg-purple-100 focus-visible:ring-purple-600 dark:bg-purple-900/40 dark:text-purple-100 dark:ring-purple-700 dark:hover:bg-purple-900/70",
    "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  ),
  CENTER_ADMIN: tint(
    "bg-red-500",
    "bg-red-50 text-red-800 ring-red-200 hover:bg-red-100 focus-visible:ring-red-600 dark:bg-red-900/40 dark:text-red-100 dark:ring-red-700 dark:hover:bg-red-900/70",
    "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  ),
  CENTER_SUPERVISOR: tint(
    "bg-orange-500",
    "bg-orange-50 text-orange-900 ring-orange-200 hover:bg-orange-100 focus-visible:ring-orange-600 dark:bg-orange-900/40 dark:text-orange-100 dark:ring-orange-700 dark:hover:bg-orange-900/70",
    "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  ),
  FINANCE_ADMIN: tint(
    "bg-green-600",
    "bg-green-50 text-green-900 ring-green-200 hover:bg-green-100 focus-visible:ring-green-700 dark:bg-green-900/40 dark:text-green-100 dark:ring-green-700 dark:hover:bg-green-900/70",
    "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  ),
  TEACHER: tint(
    "bg-blue-600",
    "bg-blue-50 text-blue-800 ring-blue-200 hover:bg-blue-100 focus-visible:ring-blue-600 dark:bg-blue-900/40 dark:text-blue-100 dark:ring-blue-700 dark:hover:bg-blue-900/70",
    "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  ),
  PARENT: tint(
    "bg-indigo-500",
    "bg-indigo-50 text-indigo-800 ring-indigo-200 hover:bg-indigo-100 focus-visible:ring-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-100 dark:ring-indigo-700 dark:hover:bg-indigo-900/70",
    "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
  ),
  STUDENT: tint(
    "bg-teal-500",
    "bg-teal-50 text-teal-900 ring-teal-200 hover:bg-teal-100 focus-visible:ring-teal-600 dark:bg-teal-900/40 dark:text-teal-100 dark:ring-teal-700 dark:hover:bg-teal-900/70",
    "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200",
  ),
};

const NEUTRAL = tint(
  "bg-gray-400",
  "bg-gray-50 text-gray-800 ring-gray-200 hover:bg-gray-100 focus-visible:ring-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:ring-gray-600",
  "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200",
);

export const roleTint = (role: string | undefined): RoleTint => (role && TINTS[role]) || NEUTRAL;
