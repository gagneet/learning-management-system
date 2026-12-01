// @featuretrace:list-toolkit — Approvals: status tabs, type filter, search and pages in the URL (UX-7b; replaces take 100).
// Layer: frontend
// Data flow: searchParams → parseListParams(APPROVALS_SPEC) → approvalsWhere (centre) → cards
// Related: lib/list-specs.ts, components/list/*
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApprovalType, type ApprovalStatus } from "@prisma/client";
import { listHref, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { APPROVALS_SPEC, approvalsWhere } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import ApprovalActions from "@/components/governance/ApprovalActions";
import { badge, card, label } from "@/components/tickets/ticketUi";

const TABS = ["PENDING", "APPROVED", "REJECTED", "EXPIRED"] as const satisfies readonly ApprovalStatus[];
const STATUS_BADGE: Record<ApprovalStatus, string> = {
  PENDING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-200",
  APPROVED: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200",
  REJECTED: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
  EXPIRED: "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
};

const BASE = "/dashboard/supervisor/governance/approvals";

export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!hasPermission(session, Permissions.APPROVAL_VIEW)) redirect("/dashboard");

  const p = parseListParams(await searchParams, APPROVALS_SPEC);
  const { current, filtered, stateKey } = listState(p, APPROVALS_SPEC);
  const where = approvalsWhere(user.centerId, p);
  const status = where.status as ApprovalStatus;
  // Switching tabs isn't narrowing; a type or search is.
  const narrowed = p.q !== "" || Boolean(p.filters.type);
  const [total, approvals] = await Promise.all([
    prisma.approvalRequest.count({ where }),
    prisma.approvalRequest.findMany({ where, orderBy: { createdAt: p.dir }, skip: p.skip, take: p.take }),
  ]);

  // Link each approval to its invoice (refunds via their payment) — only for viewers who can open invoices.
  const canViewInvoices = hasPermission(session, Permissions.FINANCE_INVOICE_VIEW_ALL);
  const refundIds = approvals.filter((a) => a.resourceType === "Refund").map((a) => a.resourceId);
  const refunds = canViewInvoices && refundIds.length
    ? await prisma.refund.findMany({ where: { id: { in: refundIds } }, select: { id: true, payment: { select: { invoiceId: true } } } })
    : [];
  const refundInvoice = new Map(refunds.map((r) => [r.id, r.payment.invoiceId]));
  const invoiceFor = (a: { resourceType: string; resourceId: string }): string | null | undefined =>
    !canViewInvoices ? null : a.resourceType === "Invoice" ? a.resourceId : a.resourceType === "Refund" ? refundInvoice.get(a.resourceId) : null;

  const now = new Date();
  const canApprove = hasPermission(session, Permissions.APPROVAL_APPROVE);
  const canReject = hasPermission(session, Permissions.APPROVAL_REJECT);
  const canApproveRefunds = hasPermission(session, Permissions.FINANCE_REFUND_APPROVE);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <main className="container mx-auto px-4 py-8 flex-1 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Approval Requests</h1>
            <p className="text-gray-600 dark:text-gray-400">Refunds, fee waivers, tutor overrides and payroll exceptions</p>
          </div>
          <Link href="/dashboard/supervisor/governance/audit" className="inline-flex min-h-11 items-center text-sm text-blue-700 dark:text-blue-300 underline">
            View audit log →
          </Link>
        </div>

        <nav aria-label="Approval status" className="flex gap-2">
          {TABS.map((t) => (
            <Link
              key={t}
              href={listHref(BASE, { ...current, status: undefined }, t === "PENDING" ? {} : { status: t })}
              aria-current={t === status ? "page" : undefined}
              className={`inline-flex min-h-11 items-center px-4 rounded-lg text-sm font-semibold ${
                t === status ? "bg-blue-600 text-white" : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700"
              }`}
            >
              {label(t)}
            </Link>
          ))}
        </nav>

        <ListToolbar
          id="approvals"
          label="Approval requests"
          searchLabel="Search requester, approver or resource"
          stateKey={stateKey}
          clearHref={listHref(BASE, {}, status === "PENDING" ? {} : { status })}
          filtered={narrowed}
          total={total}
          noun={["request", "requests"]}
          selects={[{ name: "type", label: "Type", value: p.filters.type, any: "All types", options: Object.values(ApprovalType).map((t) => [t, label(t)] as const) }]}
        >
          {status !== "PENDING" && <input type="hidden" name="status" value={status} />}
        </ListToolbar>

        {approvals.length === 0 && (
          <EmptyState filtered={narrowed} clearHref={listHref(BASE, {}, status === "PENDING" ? {} : { status })} none={`No ${label(status).toLowerCase()} requests.`} />
        )}

        <ul className="space-y-4">
          {approvals.map((a) => {
            const expired = a.status === "PENDING" && a.expiresAt < now;
            const own = a.requestedById === user.id;
            const allowed = a.type !== "REFUND" || canApproveRefunds;
            const invoiceId = invoiceFor(a);
            const metadata = a.metadata && typeof a.metadata === "object" && !Array.isArray(a.metadata) ? a.metadata : {};
            return (
              <li key={a.id} className={`${card} p-6 space-y-3`}>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">{label(a.type)}</h2>
                  <span className={`${badge} ${STATUS_BADGE[a.status]}`}>{label(a.status)}</span>
                  {expired && <span className={`${badge} bg-gray-600 text-white`}>Past expiry</span>}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Requested by <span className="font-semibold">{a.requestedByName}</span> on {a.createdAt.toLocaleString()}
                  {" · "}
                  {invoiceId ? (
                    <Link href={`/dashboard/supervisor/fees/invoices/${invoiceId}`} className="font-semibold text-blue-700 underline dark:text-blue-300">
                      View invoice{a.resourceType === "Refund" ? " for this refund" : ""}
                    </Link>
                  ) : (
                    <>{a.resourceType} <span className="font-mono">{a.resourceId}</span></>
                  )}
                  {" · "}expires {a.expiresAt.toLocaleString()}
                </p>
                {Object.keys(metadata).length > 0 && (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                    {Object.entries(metadata).map(([k, v]) => (
                      <div key={k} className="contents">
                        <dt className="text-gray-500">{k}</dt>
                        <dd className="text-gray-900 dark:text-white break-all">{typeof v === "object" ? JSON.stringify(v) : String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {a.status !== "PENDING" && (
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {label(a.status)} by {a.approvedByName ?? "—"}
                    {a.approvedAt && ` on ${a.approvedAt.toLocaleString()}`}
                    {a.comment && <>: <q>{a.comment}</q></>}
                  </p>
                )}
                {a.status === "PENDING" && !expired && !own && allowed && (canApprove || canReject) && (
                  <ApprovalActions id={a.id} canApprove={canApprove} canReject={canReject} />
                )}
                {a.status === "PENDING" && own && (
                  <p className="text-sm text-gray-500 italic">You raised this request, so another approver must decide it.</p>
                )}
              </li>
            );
          })}
        </ul>
        <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
      </main>
    </div>
  );
}
