// @featuretrace:list-toolkit — Admin classes: search name/teacher, sortable Class name, pages (UX-7c; was uncapped).
// Layer: frontend
// Data flow: searchParams → parseListParams(ADMIN_CLASSES_SPEC) → adminClassesWhere (centre, active) → table
// Related: lib/list-specs.ts, components/list/*
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { ADMIN_CLASSES_SPEC, adminClassesWhere } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";

const BASE = "/admin/classes";
const th = "px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-700 dark:text-gray-300";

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
  const [total, classes] = await Promise.all([prisma.classCohort.count({ where }), prisma.classCohort.findMany({
    where,
    include: {
      teacher: {
        select: {
          id: true,
          name: true,
        },
      },
      centre: {
        select: {
          id: true,
          name: true,
        },
      },
      _count: {
        select: {
          members: true,
          sessions: true,
        },
      },
    },
    orderBy: p.sort === "created" ? [{ createdAt: p.dir }] : [{ name: p.dir }],
    skip: p.skip,
    take: p.take,
  })]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">

      <main className="container mx-auto px-4 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              All Classes
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage class cohorts in {user.role === "SUPER_ADMIN" ? "all centers" : user.centerName}
            </p>
          </div>

          <div className="px-6 pt-6">
            <ListToolbar
              id="classes"
              label="Classes"
              searchLabel="Search class or teacher"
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
          </div>

          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
            <table className="w-full">
              <caption className="sr-only">Classes. The Class name header sorts the table.</caption>
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <SortHeader label="Class name" sortKey="name" sort={p.sort} dir={p.dir} base={BASE} current={current} className={`${th} py-1`} />
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Subject
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Teacher
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Students
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Sessions
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {classes.map((cls) => (
                  <tr key={cls.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {cls.name}
                      </div>
                      {user.role === "SUPER_ADMIN" && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {cls.centre.name}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-gray-300">{cls.subject}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {cls.teacher.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {cls._count.members} / {cls.maxCapacity}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {cls._count.sessions}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                      <Link
                        href={`/admin/classes/${cls.id}/edit`}
                        className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        Edit
                      </Link>
                      <Link
                        href={`/admin/classes/${cls.id}/schedule`}
                        className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                      >
                        Schedule
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {classes.length === 0 && (
            <div className="p-6">
              <EmptyState filtered={filtered} clearHref={BASE} none="No classes yet." />
            </div>
          )}
        </div>
        <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
      </main>
    </div>
  );
}
