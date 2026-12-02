// @featuretrace:list-toolkit — Admin users: search name/email, role filter, sortable columns, pages (UX-7a; was uncapped).
// Layer: frontend
// Data flow: searchParams → parseListParams(ADMIN_USERS_SPEC) → adminUsersWhere (centre-scoped) → table
// Related: lib/list-specs.ts, components/list/*
import { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { ADMIN_USERS_SPEC, adminUsersWhere } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";

const BASE = "/admin/users";
const ORDER = {
  name: (d: "asc" | "desc") => [{ name: d }],
  joined: (d: "asc" | "desc") => [{ createdAt: d }],
  role: (d: "asc" | "desc") => [{ role: d }, { name: "asc" as const }],
};
const th = "px-6 py-1 text-left text-xs font-medium uppercase tracking-wider text-gray-700 dark:text-gray-300";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;

  // Only admins can access this page
  if (!["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"].includes(user.role)) {
    redirect("/dashboard");
  }

  const p = parseListParams(await searchParams, ADMIN_USERS_SPEC);
  const { current, filtered, stateKey } = listState(p, ADMIN_USERS_SPEC);
  const where = adminUsersWhere(user, p);
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: { id: true, email: true, name: true, role: true, createdAt: true, center: { select: { id: true, name: true } } },
      orderBy: ORDER[p.sort](p.dir),
      skip: p.skip,
      take: p.take,
    }),
  ]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">

      <main className="container mx-auto px-4 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              All Users
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage users in {user.role === "SUPER_ADMIN" ? "all centers" : user.centerName}
            </p>
          </div>

          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <ListToolbar
              id="users"
              label="Users"
              searchLabel="Search name or email"
              stateKey={stateKey}
              clearHref={BASE}
              filtered={filtered}
              total={total}
              noun={["user", "users"]}
              selects={[{ name: "role", label: "Role", value: p.filters.role, any: "All roles", options: Object.values(Role).map((r) => [r, r.replace(/_/g, " ").toLowerCase()] as const) }]}
            >
              {current.sort && <input type="hidden" name="sort" value={current.sort} />}
              {current.dir && <input type="hidden" name="dir" value={current.dir} />}
            </ListToolbar>
          </div>

          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
            <table className="w-full">
              <caption className="sr-only">Users. Column headers with links sort the table.</caption>
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <SortHeader label="User" sortKey="name" sort={p.sort} dir={p.dir} base={BASE} current={current} defaultDir="asc" className={th} />
                  <th scope="col" className={`${th} py-3`}>Email</th>
                  <SortHeader label="Role" sortKey="role" sort={p.sort} dir={p.dir} base={BASE} current={current} defaultDir="asc" className={th} />
                  <th scope="col" className={`${th} py-3`}>Center</th>
                  <SortHeader label="Joined" sortKey="joined" sort={p.sort} dir={p.dir} base={BASE} current={current} defaultDir="desc" className={th} />
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 flex-shrink-0">
                          <div className="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {u.name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-gray-300">{u.email}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {u.center.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {u.createdAt.toLocaleDateString("en-AU")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {users.length === 0 && (
            <div className="p-6">
              <EmptyState filtered={filtered} clearHref={BASE} none="No users yet." />
            </div>
          )}
        </div>
        <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
      </main>
    </div>
  );
}
