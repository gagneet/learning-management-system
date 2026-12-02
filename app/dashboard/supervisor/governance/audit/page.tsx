import Link from "next/link";
import { redirect } from "next/navigation";
import type { AuditAction, Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { badge, button, card, input, label } from "@/components/tickets/ticketUi";

const ACTIONS = ["CREATE", "UPDATE", "DELETE", "APPROVE", "REJECT", "ESCALATE"] as const satisfies readonly AuditAction[];
const PER_PAGE = 50;

type Filters = { action?: string; resourceType?: string; userId?: string; from?: string; to?: string; page?: string };

/** YYYY-MM-DD → Date at UTC midnight, or undefined if invalid. */
function day(v?: string) {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

const asRecord = (v: Prisma.JsonValue | null): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : v == null ? {} : { value: v };
const show = (v: unknown) => (v === undefined ? "—" : typeof v === "string" ? v : JSON.stringify(v));

export default async function AuditLogPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!hasPermission(session, Permissions.AUDIT_VIEW)) redirect("/dashboard");

  const f = await searchParams;
  const action = ACTIONS.find((a) => a === f.action);
  const from = day(f.from);
  const to = day(f.to);
  const page = Math.max(1, Number.parseInt(f.page ?? "1", 10) || 1);

  const where: Prisma.AuditEventWhereInput = {
    centreId: user.centerId,
    ...(action && { action }),
    ...(f.resourceType && { resourceType: f.resourceType }),
    ...(f.userId && { userId: f.userId }),
    ...((from || to) && {
      createdAt: { ...(from && { gte: from }), ...(to && { lt: new Date(to.getTime() + 86_400_000) }) },
    }),
  };

  const [events, total, resourceTypes, actors] = await Promise.all([
    prisma.auditEvent.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    prisma.auditEvent.count({ where }),
    prisma.auditEvent.findMany({ where: { centreId: user.centerId }, distinct: ["resourceType"], select: { resourceType: true }, orderBy: { resourceType: "asc" } }),
    prisma.auditEvent.findMany({ where: { centreId: user.centerId }, distinct: ["userId"], select: { userId: true, userName: true }, orderBy: { userName: "asc" } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const pageHref = (p: number) => {
    const q = new URLSearchParams(Object.entries(f).filter(([k, v]) => k !== "page" && v) as [string, string][]);
    q.set("page", String(p));
    return `?${q}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <main className="container mx-auto px-4 py-8 flex-1 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Audit Log</h1>
            <p className="text-gray-600 dark:text-gray-400">{total} event{total === 1 ? "" : "s"} for your centre</p>
          </div>
          <Link href="/dashboard/supervisor/governance/approvals" className="inline-flex min-h-11 items-center justify-center text-sm text-blue-600 dark:text-blue-400 underline">
            View approvals →
          </Link>
        </div>

        <form method="get" className={`${card} p-4 flex flex-wrap gap-3 items-end`} aria-label="Filter audit log">
          <label className="flex flex-col text-sm text-gray-700 dark:text-gray-300">
            Action
            <select name="action" defaultValue={action ?? ""} className={input}>
              <option value="">All</option>
              {ACTIONS.map((a) => <option key={a} value={a}>{label(a)}</option>)}
            </select>
          </label>
          <label className="flex flex-col text-sm text-gray-700 dark:text-gray-300">
            Resource
            <select name="resourceType" defaultValue={f.resourceType ?? ""} className={input}>
              <option value="">All</option>
              {resourceTypes.map(({ resourceType }) => <option key={resourceType} value={resourceType}>{resourceType}</option>)}
            </select>
          </label>
          <label className="flex flex-col text-sm text-gray-700 dark:text-gray-300">
            User
            <select name="userId" defaultValue={f.userId ?? ""} className={input}>
              <option value="">All</option>
              {actors.map((a) => <option key={a.userId} value={a.userId}>{a.userName}</option>)}
            </select>
          </label>
          <label className="flex flex-col text-sm text-gray-700 dark:text-gray-300">
            From
            <input type="date" name="from" defaultValue={from ? f.from : ""} className={input} />
          </label>
          <label className="flex flex-col text-sm text-gray-700 dark:text-gray-300">
            To
            <input type="date" name="to" defaultValue={to ? f.to : ""} className={input} />
          </label>
          <button type="submit" className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>Apply</button>
          <Link href="?" className="inline-flex min-h-11 min-w-11 items-center justify-center text-sm text-blue-600 dark:text-blue-400 underline">Clear</Link>
        </form>

        <ul className="space-y-2">
          {events.length === 0 && <li className={`${card} p-6 text-gray-600 dark:text-gray-400`}>No events match these filters.</li>}
          {events.map((e) => {
            const before = asRecord(e.beforeState);
            const after = asRecord(e.afterState);
            const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];
            return (
              <li key={e.id} className={card}>
                <details>
                  <summary className="cursor-pointer p-4 flex flex-wrap items-center gap-3 text-sm">
                    <span className="text-gray-500 whitespace-nowrap">{e.createdAt.toLocaleString()}</span>
                    <span className={`${badge} bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200`}>{label(e.action)}</span>
                    <span className="font-semibold text-gray-900 dark:text-white">{e.resourceType}</span>
                    <span className="font-mono text-xs text-gray-500">{e.resourceId}</span>
                    <span className="text-gray-700 dark:text-gray-300">by {e.userName} ({label(e.userRole)})</span>
                  </summary>
                  <div className="px-4 pb-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
                    {keys.length === 0 ? (
                      <p className="text-sm text-gray-500">No state recorded.</p>
                    ) : (
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="text-xs uppercase text-gray-500">
                            <th scope="col" className="py-1 pr-4">Field</th>
                            <th scope="col" className="py-1 pr-4">Before</th>
                            <th scope="col" className="py-1">After</th>
                          </tr>
                        </thead>
                        <tbody>
                          {keys.map((k) => {
                            const changed = show(before[k]) !== show(after[k]);
                            return (
                              <tr key={k} className={changed ? "bg-yellow-50 dark:bg-yellow-900/20" : undefined}>
                                <td className="py-1 pr-4 font-mono text-gray-700 dark:text-gray-300">{k}</td>
                                <td className="py-1 pr-4 font-mono break-all text-gray-600 dark:text-gray-400">{show(before[k])}</td>
                                <td className="py-1 font-mono break-all text-gray-900 dark:text-white">{show(after[k])}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                    {e.metadata && <p className="mt-2 text-xs text-gray-500 font-mono break-all">metadata: {JSON.stringify(e.metadata)}</p>}
                    {e.ipAddress && <p className="text-xs text-gray-500">IP: {e.ipAddress}</p>}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>

        <nav aria-label="Pagination" className="flex items-center justify-between text-sm">
          {page > 1 ? <Link href={pageHref(page - 1)} className="inline-flex min-h-11 items-center justify-center text-blue-600 dark:text-blue-400 underline">← Previous</Link> : <span />}
          <span className="text-gray-600 dark:text-gray-400">Page {Math.min(page, totalPages)} of {totalPages}</span>
          {page < totalPages ? <Link href={pageHref(page + 1)} className="inline-flex min-h-11 items-center justify-center text-blue-600 dark:text-blue-400 underline">Next →</Link> : <span />}
        </nav>
      </main>
    </div>
  );
}
