// @featuretrace:centre-time — Catch-up detail: missed, due, follow-up and completed times on the package's centre clock.
// Layer: frontend
// Data flow: app/dashboard/tutor/catchups/[id]/page.tsx (centreTimezone(pkg.centreId)) → CatchUpDetail → formatInZone (centre-scoped)
// Related: lib/academic/timezone.ts
//          app/dashboard/tutor/catchups/[id]/page.tsx
import type { CatchUpStatus } from "@prisma/client";
import { catchUpResources } from "./transitions";
import { formatInZone } from "@/lib/academic/timezone";

const STATUS_STYLE: Record<CatchUpStatus, string> = {
  PENDING: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  IN_PROGRESS: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  COMPLETED: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  OVERDUE: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

export interface CatchUpDetailProps {
  studentName?: string;
  sessionTitle: string;
  missedAt: Date;
  status: CatchUpStatus;
  dueDate: Date;
  slaDueAt: Date | null;
  completedAt: Date | null;
  notes: string | null;
  resources: unknown;
  /** The package's centre zone (centreTimezone()): times show on the centre's clock. */
  timeZone: string;
}

export default function CatchUpDetail(p: CatchUpDetailProps) {
  const fmt = (d: Date) => formatInZone(d, p.timeZone, "dateTime");
  const resources = catchUpResources(p.resources);
  return (
    <section className="bg-white dark:bg-gray-800 rounded-xl shadow p-6 space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{p.sessionTitle}</h1>
        <span className={`text-xs font-bold px-2 py-1 rounded-full ${STATUS_STYLE[p.status]}`}>{p.status.replace("_", " ")}</span>
      </div>
      <dl className="grid sm:grid-cols-2 gap-4 text-sm">
        {p.studentName && (
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Student</dt>
            <dd className="font-medium text-gray-900 dark:text-white">{p.studentName}</dd>
          </div>
        )}
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Missed session</dt>
          <dd className="font-medium text-gray-900 dark:text-white">{fmt(p.missedAt)}</dd>
        </div>
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Due</dt>
          <dd className="font-medium text-gray-900 dark:text-white">{fmt(p.dueDate)}</dd>
        </div>
        {p.slaDueAt && (
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Tutor follow-up by</dt>
            <dd className="font-medium text-gray-900 dark:text-white">{fmt(p.slaDueAt)}</dd>
          </div>
        )}
        {p.completedAt && (
          <div>
            <dt className="text-gray-500 dark:text-gray-400">Completed</dt>
            <dd className="font-medium text-green-700 dark:text-green-400">{fmt(p.completedAt)}</dd>
          </div>
        )}
      </dl>
      {p.notes && (
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-white mb-1">Notes</h2>
          <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line">{p.notes}</p>
        </div>
      )}
      <div>
        <h2 className="font-semibold text-gray-900 dark:text-white mb-2">Resources</h2>
        {resources.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-sm">No resources attached yet.</p>
        ) : (
          <ul className="space-y-1">
            {resources.map((r, i) =>
              r.url ? (
                <li key={r.id ?? i}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">
                    {r.title || r.url}
                  </a>
                  {r.type && <span className="ml-2 text-xs text-gray-500">{r.type}</span>}
                </li>
              ) : null
            )}
          </ul>
        )}
      </div>
    </section>
  );
}
