// @featuretrace:list-toolkit — Tutor catch-ups (template B): tiles link to filtered lists; search student/session, sort, pages;
//                            each row has an SLA chip next to its due date.
// Layer: frontend
// Data flow: searchParams → parseListParams(TUTOR_CATCHUPS_SPEC) → tutorCatchupsWhere (own sessions) → catchupSla → table
// Related: lib/list-specs.ts, components/list/*, app/dashboard/tutor/catchups/[id]/page.tsx, lib/catchup-sla.ts
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { TUTOR_CATCHUPS_SPEC, tutorCatchupsWhere } from "@/lib/list-specs";
import { catchupSla, SLA_CHIP } from "@/lib/catchup-sla";
import { StatTile } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";
import { DataTable, ListPage, TD, TH } from "@/components/templates";

const BASE = "/dashboard/tutor/catchups";
const STATUS_WORD: Record<string, string> = { PENDING: "Pending", IN_PROGRESS: "In progress", OVERDUE: "Overdue", COMPLETED: "Completed" };

export default async function TutorCatchupsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER") redirect("/dashboard");

  const now = new Date();
  const tz = await centreTimezone(user.centerId);
  const p = parseListParams(await searchParams, TUTOR_CATCHUPS_SPEC);
  const { current, filtered, stateKey } = listState(p, TUTOR_CATCHUPS_SPEC);
  const where = tutorCatchupsWhere(user.id, p, now);
  const countFor = (status: string) =>
    prisma.catchUpPackage.count({ where: tutorCatchupsWhere(user.id, parseListParams({ status }, TUTOR_CATCHUPS_SPEC), now) });

  const [total, catchups, open, overdue, completed] = await Promise.all([
    prisma.catchUpPackage.count({ where }),
    prisma.catchUpPackage.findMany({
      where,
      include: {
        student: { select: { id: true, name: true } },
        session: { select: { id: true, title: true, startTime: true } },
      },
      orderBy: p.sort === "student" ? [{ student: { name: p.dir } }, { dueDate: "asc" }] : [{ dueDate: p.dir }],
      skip: p.skip,
      take: p.take,
    }),
    countFor("open"),
    countFor("overdue"),
    countFor("COMPLETED"),
  ]);
  const day = (d: Date) => d.toLocaleDateString("en-AU", { timeZone: tz, dateStyle: "medium" });

  return (
    <ListPage
      eyebrow="Students"
      title="Student Catch-Ups"
      description="Catch-up packages for students who missed one of your sessions. Each is due 7 days after the session."
      toolbar={
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatTile href={`${BASE}?status=open`} value={open} label="Open (incl. overdue)" />
            <StatTile href={`${BASE}?status=overdue`} value={overdue} label="Overdue" tone={overdue > 0 ? "alert" : "default"} />
            <StatTile href={`${BASE}?status=COMPLETED`} value={completed} label="Completed" />
          </div>
          <ListToolbar
            id="catchups"
            label="Catch-ups"
            searchLabel="Search student or session"
            stateKey={stateKey}
            clearHref={BASE}
            filtered={filtered}
            total={total}
            noun={["catch-up", "catch-ups"]}
            selects={[{ name: "status", label: "Status", value: p.filters.status, any: "All", options: [["open", "Open"], ["overdue", "Overdue"], ["COMPLETED", "Completed"]] }]}
          >
            {current.sort && <input type="hidden" name="sort" value={current.sort} />}
            {current.dir && <input type="hidden" name="dir" value={current.dir} />}
          </ListToolbar>
        </>
      }
      pager={<Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      {catchups.length === 0 ? (
        <EmptyState filtered={filtered} clearHref={BASE} none="No catch-up packages yet. They appear when a student misses a session." />
      ) : (
        <DataTable caption="Catch-up packages. Column headers with links sort the table." minWidth={680}>
          <thead>
            <tr>
              <SortHeader label="Student" sortKey="student" sort={p.sort} dir={p.dir} base={BASE} current={current} className={TH} />
              <th scope="col" className={TH}>Missed session</th>
              <SortHeader label="Due date" sortKey="due" sort={p.sort} dir={p.dir} base={BASE} current={current} className={TH} />
              <th scope="col" className={TH}>Status</th>
            </tr>
          </thead>
          <tbody>
            {catchups.map((cp) => {
              const sla = catchupSla(cp, now);
              const chip = SLA_CHIP[sla.tone];
              return (
                <tr key={cp.id}>
                  <td className={TD}>
                    <Link href={`${BASE}/${cp.id}`} className="inline-flex min-h-11 items-center font-medium text-[var(--role-ink,#0E6E78)] underline underline-offset-4 dark:text-blue-300">
                      {cp.student.name}
                    </Link>
                  </td>
                  <td className={TD}>
                    {cp.session.title}
                    <span className="block font-mono text-xs text-ink-2 dark:text-gray-300">{day(cp.session.startTime)}</span>
                  </td>
                  <td className={TD}>
                    <span className="block whitespace-nowrap font-mono text-xs">{day(cp.dueDate)}</span>
                    <Chip bg={chip.bg} ink={chip.ink} className="mt-1">{sla.label}</Chip>
                  </td>
                  <td className={`${TD} text-ink-2 dark:text-gray-300`}>{STATUS_WORD[cp.status] ?? cp.status}</td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
    </ListPage>
  );
}
