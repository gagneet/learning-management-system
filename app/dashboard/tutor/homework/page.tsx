// @featuretrace:homework-assign — AUD-ui-1: Homework (template B): the homework this tutor set; search, status filter, pages; handed-in rows open the marking detail.
// Layer: frontend
// Data flow: searchParams → parseListParams(TUTOR_HOMEWORK_SPEC) → tutorHomeworkWhere (own, centre-scoped) → table → /dashboard/tutor/homework/[id]
// Related: lib/list-specs.ts, app/dashboard/tutor/homework/new/page.tsx, app/dashboard/tutor/homework/[id]/page.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import type { HomeworkStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { TUTOR_HOMEWORK_SPEC, tutorHomeworkWhere } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";
import { DataTable, ListPage, TD, TH, primaryButton } from "@/components/templates";

const BASE = "/dashboard/tutor/homework";
const STATUS_WORD: Record<HomeworkStatus, string> = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "Started",
  SUBMITTED: "Handed in: to mark",
  GRADED: "Marked",
  RETURNED: "Returned",
};
const HANDED_IN: HomeworkStatus[] = ["SUBMITTED", "GRADED", "RETURNED"];

export default async function TutorHomeworkPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER" || !user.centerId) redirect("/dashboard");

  const tz = await centreTimezone(user.centerId);
  const p = parseListParams(await searchParams, TUTOR_HOMEWORK_SPEC);
  const { current, filtered, stateKey } = listState(p, TUTOR_HOMEWORK_SPEC);
  const where = tutorHomeworkWhere(user.id, user.centerId, p);

  const [total, homework] = await Promise.all([
    prisma.homeworkAssignment.count({ where }),
    prisma.homeworkAssignment.findMany({
      where,
      select: {
        id: true, status: true, dueDate: true, totalScore: true, totalMaxScore: true,
        student: { select: { id: true, name: true } },
        exercise: { select: { title: true } },
        exercises: { select: { isCompleted: true } },
      },
      orderBy: p.sort === "student" ? [{ student: { name: p.dir } }, { dueDate: "asc" }] : [{ dueDate: p.dir }],
      skip: p.skip,
      take: p.take,
    }),
  ]);

  return (
    <ListPage
      eyebrow="Students"
      title="Homework"
      description="Homework you set. Students see it on their Home and Homework pages. Handed-in work opens for marking."
      actions={<Link href={`${BASE}/new`} className={primaryButton}>Assign homework</Link>}
      toolbar={
        <ListToolbar
          id="homework"
          label="Homework"
          searchLabel="Search student or exercise"
          stateKey={stateKey}
          clearHref={BASE}
          filtered={filtered}
          total={total}
          noun={["piece of homework", "pieces of homework"]}
          selects={[{ name: "status", label: "Status", value: p.filters.status, any: "All", options: [["open", "Not handed in"], ["SUBMITTED", "To mark"], ["marked", "Marked"]] }]}
        >
          {current.sort && <input type="hidden" name="sort" value={current.sort} />}
          {current.dir && <input type="hidden" name="dir" value={current.dir} />}
        </ListToolbar>
      }
      pager={<Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      {homework.length === 0 ? (
        <EmptyState filtered={filtered} clearHref={BASE} none="You haven't set any homework yet. Choose Assign homework to set some." />
      ) : (
        <DataTable caption="Homework you set. Column headers with links sort the table." minWidth={680}>
          <thead>
            <tr>
              <SortHeader label="Student" sortKey="student" sort={p.sort} dir={p.dir} base={BASE} current={current} className={TH} />
              <th scope="col" className={TH}>Exercises</th>
              <SortHeader label="Due" sortKey="due" sort={p.sort} dir={p.dir} base={BASE} current={current} className={TH} />
              <th scope="col" className={TH}>Status</th>
            </tr>
          </thead>
          <tbody>
            {homework.map((h) => {
              const n = Math.max(1, h.exercises.length);
              const done = h.exercises.filter((e) => e.isCompleted).length;
              const handedIn = HANDED_IN.includes(h.status);
              return (
                <tr key={h.id}>
                  <td className={TD}>
                    {handedIn ? (
                      <Link href={`${BASE}/${h.id}`} className="inline-flex min-h-11 items-center font-medium text-[var(--role-ink,#0E6E78)] underline underline-offset-4 dark:text-blue-300">
                        {h.student.name}
                      </Link>
                    ) : (
                      <span className="font-medium">{h.student.name}</span>
                    )}
                  </td>
                  <td className={TD}>
                    {h.exercise.title}
                    {n > 1 && <span className="block text-xs text-ink-2 dark:text-gray-300">and {n - 1} more</span>}
                  </td>
                  <td className={`${TD} whitespace-nowrap font-mono text-xs`}>{formatInZone(h.dueDate, tz, "dayDate")}</td>
                  <td className={`${TD} text-ink-2 dark:text-gray-300`}>
                    {STATUS_WORD[h.status]}
                    {!handedIn && n > 1 && <span className="block text-xs">{done} of {n} done</span>}
                    {h.status === "GRADED" && h.totalScore !== null && <span className="block font-mono text-xs">{h.totalScore} / {h.totalMaxScore}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </DataTable>
      )}
    </ListPage>
  );
}
