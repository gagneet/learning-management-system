// @featuretrace:list-toolkit — Admin login logs: search email/name/IP, success/failed filter, pages (UX-7c; replaces take 100).
// Layer: frontend
// Data flow: searchParams → parseListParams(LOGIN_LOGS_SPEC) → loginLogsWhere (centre) → table
// Related: lib/list-specs.ts, components/list/*
import { auth } from "@/lib/auth";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { LOGIN_LOGS_SPEC, loginLogsWhere } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

const BASE = "/admin/login-logs";

export default async function AdminLoginLogsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (![
    "SUPER_ADMIN",
    "CENTER_ADMIN",
  ].includes(user.role)) {
    redirect("/dashboard");
  }

  const p = parseListParams(await searchParams, LOGIN_LOGS_SPEC);
  const { current, filtered, stateKey } = listState(p, LOGIN_LOGS_SPEC);
  const where = loginLogsWhere(user, p);
  const [total, logs] = await Promise.all([
    prisma.adminLoginLog.count({ where }),
    prisma.adminLoginLog.findMany({ where, orderBy: { createdAt: p.dir }, skip: p.skip, take: p.take }),
  ]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">

      <main className="container mx-auto px-4 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Admin Logins
            </h2>
            <p className="text-gray-700 dark:text-gray-300 mt-1">Every admin sign-in attempt, newest first.</p>
          </div>
          <div className="px-6 pt-6">
            <ListToolbar
              id="logins"
              label="Login attempts"
              searchLabel="Search email, name or IP"
              stateKey={stateKey}
              clearHref={BASE}
              filtered={filtered}
              total={total}
              noun={["attempt", "attempts"]}
              selects={[
                { name: "result", label: "Result", value: p.filters.result, any: "Any", options: [["success", "Success"], ["failed", "Failed"]] },
                { name: "dir", label: "Order", value: p.dir, options: [["desc", "Newest first"], ["asc", "Oldest first"]] },
              ]}
            />
          </div>

          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Admin
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    IP
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Country
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Result
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {log.userName || "Unknown"}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-gray-300">
                        {log.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                        {log.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {log.ipAddress || "-"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {log.ipCountry || "-"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          log.success
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                        }`}
                      >
                        {log.success ? "Success" : "Failed"}
                      </span>
                      {!log.success && log.failureReason && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {log.failureReason}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {logs.length === 0 && (
            <div className="p-6">
              <EmptyState filtered={filtered} clearHref={BASE} none="No admin sign-ins recorded yet." />
            </div>
          )}
        </div>
        <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
      </main>
    </div>
  );
}
