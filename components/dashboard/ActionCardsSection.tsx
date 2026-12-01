// @featuretrace:ui-card — Role action-card grid, built on LinkCard (one stretched link per card).
// Layer: frontend
// Related: components/ui/Card.tsx, components/dashboard/config/dashboardActions.ts
import type { ReactNode } from "react";
import { LinkCard } from "@/components/ui/Card";

export interface ActionCard {
  title: string;
  description: string;
  icon: ReactNode;
  href: string;
  badge?: string;
}

const GRID = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
} as const;

export function ActionCardsSection({ actions, columns = 3 }: { actions: ActionCard[]; columns?: 2 | 3 | 4 }) {
  return (
    <ul className={`grid ${GRID[columns]} gap-4 mt-4`}>
      {actions.map((a) => (
        <li key={a.href} className="flex">
          <LinkCard
            href={a.href}
            title={a.title}
            description={a.description}
            icon={a.icon}
            badge={a.badge}
            className="w-full p-5"
            titleClassName="text-xl font-semibold text-gray-900 dark:text-white"
          />
        </li>
      ))}
    </ul>
  );
}
