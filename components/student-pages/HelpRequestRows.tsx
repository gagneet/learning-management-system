// @featuretrace:help-request — The student's help requests as rows (open, then closed); each row's title opens the detail page.
// Layer: frontend
// Data flow: app/dashboard/student/help/StudentHelpClient.tsx → HelpRequestRows (pure, no hooks)
// Related: lib/help-requests.ts (HELP_STATUS_LABEL, OPEN_HELP_STATUSES)
// Tests: tests/api/student-pages-views.test.ts
import Link from "next/link";
import type { HelpRequestStatus } from "@prisma/client";
import { Chip } from "@/components/ui/Chip";
import { HELP_STATUS_LABEL, OPEN_HELP_STATUSES } from "@/lib/help-requests";

export interface HelpRequestRow {
  id: string;
  message: string | null;
  status: HelpRequestStatus;
  responseText: string | null;
  whenText: string;
  session: { id: string; title: string } | null;
  exercise: { id: string; title: string } | null;
}

const CHIP: Record<HelpRequestStatus, { bg: string; ink: string }> = {
  PENDING: { bg: "#FDECEA", ink: "#9B2A20" },
  ACKNOWLEDGED: { bg: "#FCF5DD", ink: "#6B4E05" },
  IN_PROGRESS: { bg: "#EAF0FA", ink: "#1E4A94" },
  RESOLVED: { bg: "#E9F5EE", ink: "#1F5C39" },
  CANCELLED: { bg: "#F3F1EC", ink: "#4A5260" },
};

export const isOpenHelp = (s: HelpRequestStatus) => (OPEN_HELP_STATUSES as readonly HelpRequestStatus[]).includes(s);

function Rows({ rows }: { rows: HelpRequestRow[] }) {
  return (
    <ul className="rounded-card-student border border-line bg-white dark:border-gray-700 dark:bg-gray-800">
      {rows.map((r) => (
        <li
          key={r.id}
          className="relative flex flex-col gap-1.5 border-t border-line-soft px-5 py-4 first:border-t-0 has-[.card-link:focus-visible]:ring-[3px] has-[.card-link:focus-visible]:ring-inset has-[.card-link:focus-visible]:ring-[var(--role-ink)] dark:has-[.card-link:focus-visible]:ring-[var(--role-pill)] dark:border-gray-700"
        >
          <div className="flex items-start gap-3">
            <h3 className="min-w-0 flex-1">
              <Link
                href={`/dashboard/student/help/${r.id}`}
                className="card-link font-read text-[17px] font-medium text-ink focus:outline-none after:absolute after:inset-0 after:content-[''] dark:text-white"
              >
                {r.message || "Asked for help"}
              </Link>
            </h3>
            <Chip bg={CHIP[r.status].bg} ink={CHIP[r.status].ink}>{HELP_STATUS_LABEL[r.status]}</Chip>
          </div>
          {r.responseText && (
            <p className="rounded-xl bg-[#F0F9F8] px-3.5 py-2.5 font-read text-[15px] text-[#0E4F56] dark:bg-teal-900/30 dark:text-teal-100">
              <span className="font-semibold">Your tutor replied:</span> {r.responseText}
            </p>
          )}
          <p className="text-[13px] text-ink-2 dark:text-gray-300">
            {r.whenText}
            {r.session && ` · ${r.session.title}`}
            {r.exercise && ` · ${r.exercise.title}`}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function HelpRequestRows({ requests }: { requests: HelpRequestRow[] }) {
  const open = requests.filter((r) => isOpenHelp(r.status));
  const closed = requests.filter((r) => !isOpenHelp(r.status));
  return (
    <>
      {open.length > 0 && (
        <section aria-labelledby="open-requests" className="flex flex-col gap-3">
          <h2 id="open-requests" className="text-lg font-semibold text-ink dark:text-white">Open requests ({open.length})</h2>
          <Rows rows={open} />
        </section>
      )}
      {closed.length > 0 && (
        <section aria-labelledby="closed-requests" className="flex flex-col gap-3">
          <h2 id="closed-requests" className="text-lg font-semibold text-ink dark:text-white">Closed ({closed.length})</h2>
          <Rows rows={closed} />
        </section>
      )}
    </>
  );
}
