"use client";
// @featuretrace:parent-overview — In-page child pills (design: 60 px, avatar 42): same cookie as the header switcher.
// Layer: frontend
// Data flow: click → rememberChild (al_child cookie) → router.refresh() → page.tsx selectedChild()
// Related: lib/parent-child.ts
//          components/shell/ChildSwitcher.tsx
//          app/dashboard/parent/ParentDashboardView.tsx
import { useRouter } from "next/navigation";
import { rememberChild } from "@/lib/parent-child";

export interface ChildPill {
  id: string;
  name: string;
  /** "Year 5 · age 10" (blank without a date of birth). */
  sub: string;
  initials: string;
  colour: string;
}

export function ChildPills({ kids, selectedId }: { kids: ChildPill[]; selectedId: string }) {
  const router = useRouter();
  return (
    <div role="group" aria-label="Choose a child" className="flex flex-wrap items-center gap-3">
      {kids.map((k) => {
        const on = k.id === selectedId;
        return (
          <button
            key={k.id}
            type="button"
            aria-pressed={on}
            onClick={() => {
              if (on) return;
              rememberChild(k.id);
              router.refresh();
            }}
            className={`flex h-[60px] items-center gap-3 rounded-full border-2 pl-2.5 pr-5 text-left text-ink transition-colors duration-150 ease-out dark:text-white ${
              on ? "border-role-parent bg-[#F8F7FD] dark:bg-gray-800" : "border-line bg-white hover:border-line-hover dark:border-gray-600 dark:bg-gray-800"
            }`}
          >
            <span
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
              style={{ background: k.colour }}
              aria-hidden="true"
            >
              {k.initials}
            </span>
            <span className="flex flex-col">
              <span className="text-[15px] font-semibold">{k.name}</span>
              {k.sub && <span className="text-xs text-ink-3 dark:text-gray-400">{k.sub}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
