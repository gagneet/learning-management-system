// @featuretrace:list-toolkit — Admin login logs: search email/name/IP, success/failed filter, pages (UX-7c; replaces take 100).
// @featuretrace:p7-admin — Template B: a log table; role chips in role tints, result in words.
// Layer: frontend
// Data flow: searchParams → parseListParams(LOGIN_LOGS_SPEC) → loginLogsWhere (centre) → table
// Related: lib/list-specs.ts, components/list/*, components/ui/RoleChip.tsx
import { auth } from "@/lib/auth";
import { listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { LOGIN_LOGS_SPEC, loginLogsWhere } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { RoleChip } from "@/components/ui/RoleChip";
import { Chip } from "@/components/ui/Chip";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatInZone } from "@/lib/academic/timezone";

const BASE = "/admin/login-logs";

export default async function AdminLoginLogsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (!["SUPER_ADMIN", "CENTER_ADMIN"].includes(user.role)) {
    redirect("/dashboard");
  }

  const p = parseListParams(await searchParams, LOGIN_LOGS_SPEC);
  const { current, filtered, stateKey } = listState(p, LOGIN_LOGS_SPEC);
  const where = loginLogsWhere(user, p);
  const [total, logs] = await Promise.all([
    prisma.adminLoginLog.count({ where }),
    // Each row in its own centre's zone (a super admin sees every centre).
    prisma.adminLoginLog.findMany({ where, orderBy: { createdAt: p.dir }, skip: p.skip, take: p.take, include: { centre: { select: { timezone: true } } } }),
  ]);

  return (
    <ListPage
      title="Admin Login Logs"
      description="Every admin sign-in attempt, newest first."
      toolbar={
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
      }
      pager={<Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      {logs.length === 0 ? (
        <EmptyState filtered={filtered} clearHref={BASE} none="No admin sign-ins recorded yet." />
      ) : (
        <DataTable caption="Admin sign-in attempts" minWidth={880}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Admin</th>
              <th scope="col" className={TH}>Email</th>
              <th scope="col" className={TH}>Role</th>
              <th scope="col" className={TH}>IP</th>
              <th scope="col" className={TH}>Country</th>
              <th scope="col" className={TH}>Result</th>
              <th scope="col" className={TH}>Time</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td className={`${TD} font-medium`}>{log.userName || "Unknown"}</td>
                <td className={`${TD} text-ink-2 dark:text-gray-300`}>{log.email}</td>
                <td className={TD}>{log.role ? <RoleChip role={log.role} /> : "–"}</td>
                <td className={`${TD} font-mono text-xs`}>{log.ipAddress || "–"}</td>
                <td className={TD}>{log.ipCountry || "–"}</td>
                <td className={TD}>
                  {log.success ? (
                    <Chip bg="#E9F5EE" ink="#1F5C39">Success</Chip>
                  ) : (
                    <>
                      <Chip bg="#FDECEA" ink="#9B2A20">Failed</Chip>
                      {log.failureReason && <span className="mt-1 block text-xs text-ink-2 dark:text-gray-300">{log.failureReason}</span>}
                    </>
                  )}
                </td>
                <td className={`${TD} whitespace-nowrap font-mono text-xs text-ink-2 dark:text-gray-300`}>{formatInZone(log.createdAt, log.centre.timezone, "stamp")}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </ListPage>
  );
}
