// @featuretrace:tutor-marking — Marking queue (template D): student search across every kind, true totals, oldest-first items capped at 50, type pills in the URL.
// Layer: frontend
// Data flow: ?q=&type= → loadTutorMarking (tutor + centre scoped; WF-11: tutor-owned items only, held ones flagged) → TutorMarkingQueue; students to check on in the footer
// Related: lib/marking/tutor-load.ts
//          app/dashboard/tutor/marking/TutorMarkingQueue.tsx
//          components/list/ListToolbar.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { parseListParams, type ListSpec, type SearchParams } from "@/lib/list-params";
import ListToolbar, { textLink } from "@/components/list/ListToolbar";
import { DataTable, TD, TH } from "@/components/templates";
import { formatInZone } from "@/lib/academic/timezone";
import { loadTutorMarking, MARKING_CAP, type StudentToCheck } from "@/lib/marking/tutor-load";
import { KIND_LABEL, parseMarkFilter, TUTOR_MARK_KINDS, type TutorMarkKind } from "@/lib/marking/tutor-queue";
import TutorMarkingQueue, { type FilterLink } from "./TutorMarkingQueue";

const BASE = "/dashboard/tutor/marking";
const SPEC: ListSpec<"oldest", never> = { sorts: ["oldest"], defaultSort: "oldest", defaultDir: "asc", filters: {} };

const href = (q: string, type: "all" | TutorMarkKind) => {
  const sp = new URLSearchParams({ ...(q && { q }), ...(type !== "all" && { type }) }).toString();
  return sp ? `${BASE}?${sp}` : BASE;
};

export default async function TutorMarkingPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER") redirect("/dashboard");
  // A teacher without a centre has nothing to mark; fail closed rather than drop the centre filter.
  const centreId = user.centerId;
  if (!centreId) redirect("/dashboard");

  const sp = await searchParams;
  const { q } = parseListParams(sp, SPEC);
  const type = parseMarkFilter(sp.type);
  const m = await loadTutorMarking(user.id, centreId, q);
  const total = m.totals.lesson + m.totals.paper + m.totals.homework;
  const rows = type ? m.rows.filter((r) => r.kind === type) : m.rows;
  const of = type ? m.totals[type] : total;

  const filters: FilterLink[] = [
    { key: "all", label: "All", count: total, href: href(q, "all") },
    ...TUTOR_MARK_KINDS.map((k) => ({ key: k, label: KIND_LABEL[k], count: m.totals[k], href: href(q, k) })),
  ];

  const header = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-5">
        <h1 className="flex-1 text-[22px] font-semibold text-ink dark:text-white">Marking queue</h1>
        <dl className="flex flex-wrap gap-7 text-[13px] text-ink-2 dark:text-gray-300">
          {(
            [
              [total, "waiting", false],
              [m.pastSla, "past 48 h", m.pastSla > 0],
              [m.attentionTotal, "need attention", false],
              [m.notStartedTotal, "not started", false],
            ] as const
          ).map(([v, l, warn]) => (
            <div key={l} className="flex flex-col-reverse">
              <dt>{l}</dt>
              <dd className={`text-xl font-semibold ${warn ? "text-amber-700 dark:text-amber-300" : "text-ink dark:text-white"}`}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex flex-wrap items-center gap-3 [&>form]:flex-1 [&>form]:border-0 [&>form]:bg-transparent [&>form]:p-0 dark:[&>form]:bg-transparent">
        <ListToolbar
          id="marking"
          label="Marking queue"
          searchLabel="Search student"
          stateKey=""
          clearHref={BASE}
          filtered={q !== "" || type !== null}
          total={total}
          noun={["item to mark", "items to mark"]}
        >
          {type && <input type="hidden" name="type" value={type} />}
        </ListToolbar>
      </div>
      {rows.length < of && <p className="text-[13px] text-ink-2 dark:text-gray-300">Showing the oldest {rows.length} of {of}. Mark these first, or search for a student.</p>}
    </div>
  );

  return (
    <TutorMarkingQueue
      header={header}
      filters={filters}
      current={type ?? "all"}
      rows={rows}
      canSendToAssessor={m.canSendToAssessor}
      emptyText={q ? "Nothing to mark for that search." : "Nothing waiting. Submitted lessons, homework and paper work from your sessions appear here (paper goes to the assessor if your centre has one)."}
      timeZone={m.timeZone}
      footer={<StudentsToCheck attention={m.attention} attentionTotal={m.attentionTotal} notStarted={m.notStarted} notStartedTotal={m.notStartedTotal} timeZone={m.timeZone} />}
    />
  );
}

function StudentsToCheck({ attention, attentionTotal, notStarted, notStartedTotal, timeZone }: { attention: StudentToCheck[]; attentionTotal: number; notStarted: StudentToCheck[]; notStartedTotal: number; timeZone: string }) {
  const day = (iso: string) => formatInZone(iso, timeZone, "date");
  const capped = (shown: number, total: number) =>
    shown < total ? <p className="text-[13px] text-ink-2 dark:text-gray-300">Showing {shown} of {total} (up to {MARKING_CAP}). Search for a student to narrow it.</p> : null;
  return (
    <div className="mx-auto flex max-w-[1176px] flex-col gap-6">
      <section id="attention" aria-labelledby="attention-title" className="flex scroll-mt-24 flex-col gap-3">
        <div>
          <h2 id="attention-title" className="text-base font-semibold text-ink dark:text-white">
            Students needing attention ({attentionTotal})
          </h2>
          <p className="text-[13px] text-ink-2 dark:text-gray-300">Started one of your courses but under half way.</p>
        </div>
        {capped(attention.length, attentionTotal)}
        {attention.length === 0 ? (
          <p className="text-sm text-ink-2 dark:text-gray-300">Everyone who has started is past half way.</p>
        ) : (
          <DataTable caption="Students needing attention">
            <thead>
              <tr>
                <th scope="col" className={TH}>Student</th>
                <th scope="col" className={TH}>Course</th>
                <th scope="col" className={TH}>Progress</th>
                <th scope="col" className={TH}>Enrolled</th>
                <th scope="col" className={TH}><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {attention.map((e) => (
                <tr key={e.id}>
                  <td className={TD}>
                    <span className="font-medium">{e.name}</span>
                    <span className="block text-xs text-ink-2 dark:text-gray-300">{e.email}</span>
                  </td>
                  <td className={TD}>{e.course}</td>
                  <td className={TD}>
                    <span className="flex items-center gap-2">
                      <span className="h-1.5 w-24 overflow-hidden rounded-full bg-subtle dark:bg-gray-700" aria-hidden="true">
                        <span className="block h-full rounded-full bg-[#C0601A]" style={{ width: `${e.progress}%` }} />
                      </span>
                      <span className="font-mono text-xs">{e.progress.toFixed(0)}%</span>
                    </span>
                  </td>
                  <td className={`${TD} whitespace-nowrap`}>{day(e.enrolledAt)}</td>
                  <td className={TD}>
                    <Link href={`/dashboard/tutor/students/${e.studentId}`} className={textLink}>
                      View student<span className="sr-only">: {e.name}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>

      {notStarted.length > 0 && (
        <section id="not-started" aria-labelledby="not-started-title" className="flex scroll-mt-24 flex-col gap-3">
          <h2 id="not-started-title" className="text-base font-semibold text-ink dark:text-white">
            Students who haven&apos;t started ({notStartedTotal})
          </h2>
          {capped(notStarted.length, notStartedTotal)}
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {notStarted.map((e) => (
              <li key={e.id} className="flex min-w-0 items-center gap-3 rounded-card border border-line bg-white px-4 py-2 dark:border-gray-700 dark:bg-gray-800">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink dark:text-white">{e.name}</span>
                  <span className="block truncate text-xs text-ink-2 dark:text-gray-300">
                    {e.course} · enrolled {day(e.enrolledAt)}
                  </span>
                </span>
                <Link href={`/dashboard/tutor/students/${e.studentId}`} className={textLink}>
                  View student<span className="sr-only">: {e.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
