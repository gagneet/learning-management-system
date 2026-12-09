// @featuretrace:list-toolkit — Admin classes: search name/tutor, sortable Class name, pages (UX-7c; was uncapped).
// @featuretrace:p7-admin — Template B: a seat bar per class (one tick per student, amber above 6), "6 of 18 places taken" (R2-12) and a worded warning above 6.
// Layer: frontend
// Data flow: searchParams → parseListParams(ADMIN_CLASSES_SPEC) → adminClassesWhere (centre, active) → table
// Related: lib/list-specs.ts, components/list/*, components/ui/SeatBar.tsx, lib/tutoring/capacity.ts
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Plus } from "lucide-react";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { ADMIN_CLASSES_SPEC, adminClassesWhere } from "@/lib/list-specs";
import { EFFECTIVE_GROUP_SIZE } from "@/lib/tutoring/capacity";
import ListToolbar, { textLink } from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";
import { DataTable, ListPage, TD, TH, primaryButton } from "@/components/templates";
import { SeatBar } from "@/components/ui/SeatBar";
import { SubjectChip } from "@/components/ui/Chip";

const BASE = "/admin/classes";

export default async function AdminClassesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  // Only admins can access this page
  if (!["SUPER_ADMIN", "CENTER_ADMIN"].includes(user.role)) {
    redirect("/dashboard");
  }

  const p = parseListParams(await searchParams, ADMIN_CLASSES_SPEC);
  const { current, filtered, stateKey } = listState(p, ADMIN_CLASSES_SPEC);
  const where = adminClassesWhere(user, p);
  const [total, classes] = await Promise.all([
    prisma.classCohort.count({ where }),
    prisma.classCohort.findMany({
      where,
      include: {
        teacher: { select: { id: true, name: true } },
        centre: { select: { id: true, name: true } },
        _count: { select: { members: true, sessions: true } },
      },
      orderBy: p.sort === "created" ? [{ createdAt: p.dir }] : [{ name: p.dir }],
      skip: p.skip,
      take: p.take,
    }),
  ]);

  return (
    <ListPage
      eyebrow={user.role === "SUPER_ADMIN" ? "All centres" : user.centerName}
      title="Classes"
      description={`Class cohorts, their tutor and how full they are. Small-group tuition works best at ${EFFECTIVE_GROUP_SIZE} students or fewer.`}
      actions={
        <Link href="/admin/classes/create" className={primaryButton}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New class
        </Link>
      }
      toolbar={
        <ListToolbar
          id="classes"
          label="Classes"
          searchLabel="Search class or tutor"
          stateKey={stateKey}
          clearHref={BASE}
          filtered={filtered}
          total={total}
          noun={["class", "classes"]}
          selects={[]}
        >
          {current.sort && <input type="hidden" name="sort" value={current.sort} />}
          {current.dir && <input type="hidden" name="dir" value={current.dir} />}
        </ListToolbar>
      }
      pager={<Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      {classes.length === 0 ? (
        <EmptyState filtered={filtered} clearHref={BASE} none="No classes yet." />
      ) : (
        <DataTable caption="Classes. The Class name header sorts the table." minWidth={820}>
          <thead>
            <tr>
              <SortHeader label="Class name" sortKey="name" sort={p.sort} dir={p.dir} base={BASE} current={current} className={TH} />
              <th scope="col" className={TH}>Subject</th>
              <th scope="col" className={TH}>Tutor</th>
              <th scope="col" className={TH}>Students</th>
              <th scope="col" className={TH}>Sessions</th>
              <th scope="col" className={`${TH} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {classes.map((cls) => {
              const n = cls._count.members;
              const over = n > EFFECTIVE_GROUP_SIZE;
              const capOver = cls.maxCapacity > EFFECTIVE_GROUP_SIZE;
              return (
                <tr key={cls.id} className="hover:bg-paper dark:hover:bg-gray-700/50">
                  <td className={TD}>
                    <span className="font-medium">{cls.name}</span>
                    {user.role === "SUPER_ADMIN" && <span className="block text-xs text-ink-3 dark:text-gray-400">{cls.centre.name}</span>}
                  </td>
                  <td className={TD}>
                    <SubjectChip subject={cls.subject} />
                  </td>
                  <td className={`${TD} text-ink-2 dark:text-gray-300`}>{cls.teacher.name}</td>
                  <td className={TD}>
                    <span className="flex flex-col gap-1">
                      <span className="flex items-center gap-2">
                        <SeatBar count={n} recommended={EFFECTIVE_GROUP_SIZE} />
                        <span className="text-xs text-ink-2 dark:text-gray-300">
                          {n} of {cls.maxCapacity} places taken
                        </span>
                      </span>
                      {(over || capOver) && (
                        <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                          {over ? `${n - EFFECTIVE_GROUP_SIZE} above ${EFFECTIVE_GROUP_SIZE}` : `Group size ${cls.maxCapacity} is above ${EFFECTIVE_GROUP_SIZE}`}
                        </span>
                      )}
                    </span>
                  </td>
                  <td className={`${TD} font-mono text-xs text-ink-2 dark:text-gray-300`}>{cls._count.sessions}</td>
                  <td className={`${TD} text-right`}>
                    <span className="inline-flex gap-4">
                      <Link href={`/admin/classes/${cls.id}/edit`} className={textLink} aria-label={`Edit ${cls.name}`}>
                        Edit
                      </Link>
                      <Link href={`/admin/classes/${cls.id}/schedule`} className={textLink} aria-label={`Schedule for ${cls.name}`}>
                        Schedule
                      </Link>
                    </span>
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
