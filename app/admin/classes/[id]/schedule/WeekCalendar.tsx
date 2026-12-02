// @featuretrace:p7-admin — Class week calendar: seven day columns (Mon–Sun) with each recurring slot's start–end; today marked in words.
// Layer: frontend
// Data flow: page → weekSlots(rules, monday) → this view (no I/O)
// Related: lib/admin/week-calendar.ts, app/admin/classes/[id]/schedule/page.tsx
import type { WeekDay } from "@/lib/admin/week-calendar";

const dayNum = (date: string) => Number(date.slice(8, 10));

export function WeekCalendar({ days, today }: { days: WeekDay[]; today: string }) {
  return (
    <ol className="grid grid-cols-1 overflow-hidden rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800 sm:grid-cols-7" aria-label="Week">
      {days.map((d) => {
        const isToday = d.date === today;
        return (
          <li key={d.date} className="flex min-h-[132px] flex-col gap-2 border-b border-line-soft p-3 last:border-b-0 dark:border-gray-700 sm:border-b-0 sm:border-r sm:last:border-r-0">
            <p className="flex items-baseline gap-1.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">{d.label}</span>
              <span className={`text-lg font-semibold ${isToday ? "text-[var(--role-ink,#1C2430)] dark:text-white" : "text-ink dark:text-white"}`}>{dayNum(d.date)}</span>
              {isToday && <span className="rounded-full bg-[var(--role-pill,#F3F1EC)] px-1.5 text-[11px] font-semibold text-[var(--role-ink,#1C2430)] dark:bg-gray-700 dark:text-white">Today</span>}
            </p>
            {d.slots.length === 0 ? (
              <p className="text-xs text-ink-3 dark:text-gray-400">No class</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {d.slots.map((s) => (
                  <li key={`${s.ruleId}-${s.start}`} className="rounded-[10px] border-l-[3px] border-[var(--role,#2F62B8)] bg-[var(--role-pill,#EAF0FA)] px-2 py-1.5 text-xs text-ink dark:bg-gray-700 dark:text-white">
                    <span className="font-mono font-medium">
                      {s.start}–{s.end}
                    </span>
                    <span className="block text-ink-2 dark:text-gray-300">{s.durationMin} min</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
