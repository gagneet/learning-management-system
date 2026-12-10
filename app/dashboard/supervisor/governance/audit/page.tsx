// @featuretrace:governance — Audit log (template B, dense): filters in the URL, one row per event with a mono timestamp and the
// before / after diff on demand.
// Layer: frontend
// Data flow: searchParams → where (centre) → AuditEvent rows → table
// Related: lib/audit.ts, app/dashboard/supervisor/governance/approvals/page.tsx
// @featuretrace:super-admin-scope — OPS-12: a super admin reads every centre's audit events (Centre column, Centre filter
// ?centreId=); each row is stamped in its own centre's zone.
// @featuretrace:centre-time — Audit rows stamped in the centre zone; From/To are the centre's calendar days (dayRange), not UTC days.
import Link from "next/link";
import { redirect } from "next/navigation";
import type { AuditAction, Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { badge, button, card, label, primaryFill } from "@/components/tickets/ticketUi";
import { field, fieldLabel, textLink } from "@/components/list/ListToolbar";
import EmptyState from "@/components/list/EmptyState";
import { DataTable, ListPage, TH } from "@/components/templates";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { dayRange } from "@/lib/list-specs";
import { centreOptions, centreScope } from "@/lib/centre-scope";

const ACTIONS = ["CREATE", "UPDATE", "DELETE", "APPROVE", "REJECT", "ESCALATE"] as const satisfies readonly AuditAction[];
const PER_PAGE = 50;
/** Dense rows: the log is scanned, not read. */
const DENSE = "px-4 py-2 align-top text-[13px] text-ink dark:text-gray-100";

type Filters = { centreId?: string; action?: string; resourceType?: string; userId?: string; from?: string; to?: string; page?: string };

const asRecord = (v: Prisma.JsonValue | null): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : v == null ? {} : { value: v };
const show = (v: unknown) => (v === undefined ? "—" : typeof v === "string" ? v : JSON.stringify(v));

export default async function AuditLogPage({ searchParams }: { searchParams: Promise<Filters> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!hasPermission(session, Permissions.AUDIT_VIEW)) redirect("/dashboard");
  const f = await searchParams;
  // OPS-12: undefined = every centre (a super admin with no centre filter); everyone else is held to their own centre.
  const centres = await centreOptions(session);
  const centreId = centreScope(session, typeof f.centreId === "string" ? f.centreId : undefined, centres);
  const centreName = new Map(centres.map((c) => [c.id, c.name]));
  const showCentre = centres.length > 0 && !centreId;
  const timeZone = await centreTimezone(centreId ?? user.centerId);
  const tzOf = (id: string | null) => centres.find((c) => c.id === id)?.timezone ?? timeZone;
  const action = ACTIONS.find((a) => a === f.action);
  // From/To are the centre's calendar days (WF-1), not UTC days.
  const createdAt = dayRange(f.from, f.to, timeZone);
  const from = createdAt?.gte && f.from;
  const to = createdAt?.lt && f.to;
  const page = Math.max(1, Number.parseInt(f.page ?? "1", 10) || 1);

  const where: Prisma.AuditEventWhereInput = {
    centreId,
    ...(action && { action }),
    ...(f.resourceType && { resourceType: f.resourceType }),
    ...(f.userId && { userId: f.userId }),
    ...(createdAt && { createdAt }),
  };

  const [events, total, resourceTypes, actors] = await Promise.all([
    prisma.auditEvent.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    prisma.auditEvent.count({ where }),
    prisma.auditEvent.findMany({ where: { centreId }, distinct: ["resourceType"], select: { resourceType: true }, orderBy: { resourceType: "asc" } }),
    prisma.auditEvent.findMany({ where: { centreId }, distinct: ["userId"], select: { userId: true, userName: true }, orderBy: { userName: "asc" } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const pageHref = (p: number) => {
    const q = new URLSearchParams(Object.entries(f).filter(([k, v]) => k !== "page" && v) as [string, string][]);
    q.set("page", String(p));
    return `?${q}`;
  };

  const actionTone: Record<string, string> = {
    CREATE: "bg-[#E9F5EE] text-[#1F5C39] dark:bg-green-950/60 dark:text-green-200",
    UPDATE: "bg-[#EAF0FA] text-[#1E4A94] dark:bg-blue-950/60 dark:text-blue-200",
    DELETE: "bg-[#FDECEA] text-[#9B2A20] dark:bg-red-950/60 dark:text-red-200",
    APPROVE: "bg-[#E9F5EE] text-[#1F5C39] dark:bg-green-950/60 dark:text-green-200",
    REJECT: "bg-[#FDECEA] text-[#9B2A20] dark:bg-red-950/60 dark:text-red-200",
    ESCALATE: "bg-[#FDF1E6] text-[#7E3D12] dark:bg-orange-950/60 dark:text-orange-200",
  };
  const filtered = Boolean(centreId && centres.length > 0) || Boolean(action || f.resourceType || f.userId || from || to);

  return (
    <ListPage
      eyebrow="Governance"
      title="Audit Log"
      description={`Every privileged change in ${centres.length === 0 ? "your centre" : centreId ? centreName.get(centreId) : "every centre"}, newest first.`}
      actions={<Link href="/dashboard/supervisor/governance/approvals" className={textLink}>Approvals</Link>}
      toolbar={
        <>
          <form method="get" className={`${card} flex flex-wrap items-end gap-3 p-4`} aria-label="Filter audit log">
            {centres.length > 0 && (
              <label className={fieldLabel}>
                Centre
                <select name="centreId" defaultValue={centreId ?? ""} className={`${field} mt-1 block`}>
                  <option value="">All centres</option>
                  {centres.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            )}
            <label className={fieldLabel}>
              Action
              <select name="action" defaultValue={action ?? ""} className={`${field} mt-1 block`}>
                <option value="">All</option>
                {ACTIONS.map((a) => <option key={a} value={a}>{label(a)}</option>)}
              </select>
            </label>
            <label className={fieldLabel}>
              Resource
              <select name="resourceType" defaultValue={f.resourceType ?? ""} className={`${field} mt-1 block`}>
                <option value="">All</option>
                {resourceTypes.map(({ resourceType }) => <option key={resourceType} value={resourceType}>{resourceType}</option>)}
              </select>
            </label>
            <label className={fieldLabel}>
              User
              <select name="userId" defaultValue={f.userId ?? ""} className={`${field} mt-1 block`}>
                <option value="">All</option>
                {actors.map((a) => <option key={a.userId} value={a.userId}>{a.userName}</option>)}
              </select>
            </label>
            <label className={fieldLabel}>
              From
              <input type="date" name="from" defaultValue={from || ""} className={`${field} mt-1 block`} />
            </label>
            <label className={fieldLabel}>
              To
              <input type="date" name="to" defaultValue={to || ""} className={`${field} mt-1 block`} />
            </label>
            <button type="submit" className={`${button} ${primaryFill}`}>Apply</button>
            {filtered && <Link href="?" className={textLink}>Clear</Link>}
          </form>
          <p role="status" className="text-[13px] font-medium text-ink-2 dark:text-gray-200">
            {total} event{total === 1 ? "" : "s"}
          </p>
        </>
      }
      pager={
        totalPages > 1 ? (
          <nav aria-label="Pages" className="flex items-center justify-between gap-4">
            {page > 1 ? <Link href={pageHref(page - 1)} className={textLink}>Previous page</Link> : <span />}
            <span className="font-mono text-xs text-ink-2 dark:text-gray-200">Page {Math.min(page, totalPages)} of {totalPages}</span>
            {page < totalPages ? <Link href={pageHref(page + 1)} className={textLink}>Next page</Link> : <span />}
          </nav>
        ) : undefined
      }
    >
      {events.length === 0 ? (
        <EmptyState filtered={filtered} clearHref="?" none="No events recorded yet." />
      ) : (
        <DataTable caption="Audit events, newest first" minWidth={900}>
          <thead>
            <tr>
              <th scope="col" className={`${TH} w-[170px]`}>Time</th>
              <th scope="col" className={`${TH} w-[100px]`}>Action</th>
              <th scope="col" className={TH}>Resource</th>
              {showCentre && <th scope="col" className={TH}>Centre</th>}
              <th scope="col" className={TH}>By</th>
              <th scope="col" className={`${TH} w-[260px]`}>Changes</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => {
              const before = asRecord(e.beforeState);
              const after = asRecord(e.afterState);
              const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];
              const changed = keys.filter((k) => show(before[k]) !== show(after[k]));
              return (
                <tr key={e.id}>
                  <td className={`${DENSE} whitespace-nowrap font-mono text-xs text-ink-2 dark:text-gray-300`}>{formatInZone(e.createdAt, tzOf(e.centreId), "stamp")}</td>
                  <td className={DENSE}><span className={`${badge} ${actionTone[e.action] ?? "bg-subtle text-ink-2"}`}>{label(e.action)}</span></td>
                  <td className={DENSE}>
                    <span className="font-medium">{e.resourceType}</span>
                    <span className="block break-all font-mono text-[11px] text-ink-3 dark:text-gray-400">{e.resourceId}</span>
                  </td>
                  {showCentre && <td className={DENSE}>{(e.centreId && centreName.get(e.centreId)) ?? "—"}</td>}
                  <td className={DENSE}>
                    {e.userName}
                    <span className="block text-xs text-ink-2 dark:text-gray-300">{label(e.userRole)}</span>
                  </td>
                  <td className={DENSE}>
                    {keys.length === 0 && !e.metadata && !e.ipAddress ? (
                      <span className="text-xs text-ink-3 dark:text-gray-400">No state recorded</span>
                    ) : (
                      <details>
                        <summary className="inline-flex min-h-9 min-w-11 cursor-pointer items-center text-xs font-medium text-[var(--role-ink,#0E6E78)] [@media(pointer:coarse)]:min-h-11 dark:text-blue-300">
                          {changed.length ? `${changed.length} field${changed.length === 1 ? "" : "s"} changed` : "Details"}
                        </summary>
                        {keys.length > 0 && (
                          <table className="mt-1 w-full text-left text-xs">
                            <thead>
                              <tr className="font-mono text-[10px] uppercase text-ink-3 dark:text-gray-400">
                                <th scope="col" className="py-1 pr-2 font-normal">Field</th>
                                <th scope="col" className="py-1 pr-2 font-normal">Before</th>
                                <th scope="col" className="py-1 font-normal">After</th>
                              </tr>
                            </thead>
                            <tbody>
                              {keys.map((k) => (
                                <tr key={k} className={changed.includes(k) ? "bg-[#FCF5DD] dark:bg-amber-950/40" : undefined}>
                                  <td className="py-0.5 pr-2 font-mono text-ink-2 dark:text-gray-300">{k}</td>
                                  <td className="break-all py-0.5 pr-2 font-mono text-ink-2 dark:text-gray-300">{show(before[k])}</td>
                                  <td className="break-all py-0.5 font-mono text-ink dark:text-white">{show(after[k])}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                        {e.metadata && <p className="mt-1 break-all font-mono text-[11px] text-ink-2 dark:text-gray-300">metadata: {JSON.stringify(e.metadata)}</p>}
                        {e.ipAddress && <p className="font-mono text-[11px] text-ink-2 dark:text-gray-300">IP {e.ipAddress}</p>}
                      </details>
                    )}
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
