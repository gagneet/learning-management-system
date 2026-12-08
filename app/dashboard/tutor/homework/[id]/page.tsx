// @featuretrace:tutor-marking — One homework assignment as the selected item of the marking queue (template D detail pane).
// Layer: frontend
// Data flow: id → loadHomeworkRow (centre check, same rule as PATCH /api/v1/homework/[id]) + the tutor's queue → TutorMarkingQueue (this item selected)
// Related: app/dashboard/tutor/marking/page.tsx
//          app/dashboard/tutor/marking/TutorMarkingQueue.tsx
//          lib/marking/tutor-load.ts
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import PageCrumb from "@/components/navigation/PageCrumb";
import { loadHomeworkRow, loadTutorMarking } from "@/lib/marking/tutor-load";
import { KIND_LABEL, rowKey, TUTOR_MARK_KINDS } from "@/lib/marking/tutor-queue";
import TutorMarkingQueue, { type FilterLink } from "../../marking/TutorMarkingQueue";

const BASE = "/dashboard/tutor/marking";

export default async function HomeworkGradePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!["TEACHER", "CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"].includes(user.role)) redirect("/dashboard");

  const { id } = await params;
  const found = await loadHomeworkRow(id);
  // Same rule as the grading API (PATCH /api/v1/homework/[id]): centre staff; no centre fails closed.
  if (!found || (user.role !== "SUPER_ADMIN" && (!user.centerId || found.centreId !== user.centerId))) notFound();
  const { row } = found;

  // A tutor sees their whole queue with this item selected; other staff see just this item.
  const queue = user.role === "TEACHER" && user.centerId ? await loadTutorMarking(user.id, user.centerId, "") : null;
  const rows = queue ? (queue.rows.some((r) => rowKey(r) === rowKey(row)) ? queue.rows : [row, ...queue.rows]) : [row];
  const filters: FilterLink[] = queue
    ? [
        { key: "all", label: "All", count: queue.totals.lesson + queue.totals.paper + queue.totals.homework, href: BASE },
        ...TUTOR_MARK_KINDS.map((k) => ({ key: k, label: KIND_LABEL[k], count: queue.totals[k], href: `${BASE}?type=${k}` })),
      ]
    : [];

  return (
    <>
      <PageCrumb label={row.title} />
      <TutorMarkingQueue
        header={
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h1 className="text-[22px] font-semibold text-ink dark:text-white">Homework: {row.title}</h1>
            <p className="text-[13px] text-ink-2 dark:text-gray-300">
              {row.studentName} · {row.homework?.courseTitle ?? "Tutoring"} · {(row.homework?.status ?? "").replace(/_/g, " ").toLowerCase()}
            </p>
          </div>
        }
        filters={filters}
        current="all"
        rows={rows}
        initialKey={rowKey(row)}
        afterMark="queue"
        emptyText="Nothing waiting."
        timeZone={found.timeZone}
      />
    </>
  );
}
