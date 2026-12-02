// @featuretrace:student-pages — Catch-up (template E): a player frame around the missed lesson's plan, the tutor's notes and resources.
// Layer: frontend
// Data flow: app/dashboard/student/catchups/[id]/page.tsx (own package + its session plan) → CatchUpPlayerView (pure; actions passed in)
// Related: components/exercises/player/PlayerHeader.tsx, components/exercises/player/parts.tsx (PanelCard, GoalsCard)
//          components/catchups/transitions.ts (catchUpResources)
// Tests: tests/api/student-pages-views.test.ts
import type { ReactNode } from "react";
import Link from "next/link";
import { ExternalLink, Laptop, PencilLine, Play, User, type LucideIcon } from "lucide-react";
import type { CatchUpStatus, PlanItemKind } from "@prisma/client";
import { PlayerHeader } from "@/components/exercises/player/PlayerHeader";
import { GoalsCard, PanelCard, type Goal } from "@/components/exercises/player/parts";
import { Chip } from "@/components/ui/Chip";
import type { CatchUpResource } from "@/components/catchups/transitions";
import type { CatchUpRow } from "@/lib/student-pages";

export interface MissedStep {
  id: string;
  kind: PlanItemKind;
  title: string;
  minutes: number;
  /** Active exercise to practise, if the step has one. */
  exerciseId: string | null;
}

const KIND: Record<PlanItemKind, { label: string; Icon: LucideIcon }> = {
  COMPUTER: { label: "On the computer", Icon: Laptop },
  TUTOR_LED: { label: "With your tutor", Icon: User },
  WRITTEN: { label: "On paper", Icon: PencilLine },
};

export function catchUpGoals(status: CatchUpStatus): Goal[] {
  const done = status === "COMPLETED";
  const started = status === "IN_PROGRESS";
  return [
    { label: "Open your catch-up", state: "done" },
    { label: "Do the missed lesson", state: done ? "done" : "current", message: !done && !started ? "Start with the first step below." : undefined },
    { label: "Tell your tutor it's done", state: done ? "done" : "todo" },
  ];
}

export default function CatchUpPlayerView({
  row, status, steps, notes, resources, actions,
}: {
  row: CatchUpRow;
  status: CatchUpStatus;
  steps: MissedStep[];
  notes: string | null;
  resources: CatchUpResource[];
  /** The student's status buttons (client component). */
  actions: ReactNode;
}) {
  const links = resources.filter((r) => r.url);
  return (
    <div className="flex flex-col gap-7">
      <PlayerHeader exitHref="/dashboard/student/catchups" exitLabel="Exit" path={`Catch-up · ${row.title}`} />
      <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-6">
          <header className="flex flex-col gap-2">
            <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[34px] dark:text-white">Catch up: {row.title}</h1>
            <p className="flex flex-wrap items-center gap-2 font-read text-lg text-ink-2 dark:text-gray-300">
              {row.missedText} · {row.dueText}
              <Chip>{row.stateLabel}</Chip>
            </p>
          </header>

          <section aria-labelledby="missed-title" className="flex flex-col gap-4 rounded-card-student border border-[#E2E8E6] bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
            <h2 id="missed-title" className="text-xl font-semibold text-ink dark:text-white">The lesson you missed</h2>
            {steps.length === 0 ? (
              <p className="font-read text-[17px] text-ink-2 dark:text-gray-300">There was no plan saved for this lesson. Use your tutor&apos;s notes and links.</p>
            ) : (
              <ol className="flex flex-col gap-2.5">
                {steps.map((s, i) => {
                  const k = KIND[s.kind];
                  return (
                    <li key={s.id} className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-4 rounded-2xl border-2 border-[#EEF2F1] px-4 py-3 sm:grid-cols-[40px_minmax(0,1fr)_auto] dark:border-gray-700">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EEF2F1] font-mono text-sm font-semibold text-ink-2 dark:bg-gray-700 dark:text-gray-200" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <strong className="font-read text-[17px] font-medium text-ink dark:text-white">{s.title}</strong>
                        <span className="flex items-center gap-1.5 text-[13px] text-ink-2 dark:text-gray-300">
                          <k.Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          {k.label} · {s.minutes} min
                        </span>
                      </span>
                      {s.exerciseId && (
                        <Link
                          href={`/dashboard/student/exercises/${s.exerciseId}`}
                          className="col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-role-student px-4 text-sm font-semibold text-white hover:bg-[#0B6A73] sm:col-span-1"
                        >
                          <Play className="h-4 w-4" aria-hidden="true" />
                          Practise<span className="sr-only">: {s.title}</span>
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {(notes || links.length > 0) && (
            <PanelCard title="From your tutor">
              {notes && <p className="whitespace-pre-line font-read text-[17px] text-ink dark:text-gray-100">{notes}</p>}
              {links.length > 0 && (
                <ul className="flex flex-col gap-1">
                  {links.map((r, i) => (
                    <li key={r.id ?? i}>
                      <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 font-medium text-[#0E6E78] underline underline-offset-2 dark:text-teal-300">
                        {r.title || r.url}
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </PanelCard>
          )}
        </div>

        <aside className="flex flex-col gap-5" aria-label="Goals and steps">
          <GoalsCard goals={catchUpGoals(status)} />
          {actions}
        </aside>
      </div>
    </div>
  );
}
